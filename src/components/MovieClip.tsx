import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { CourseGroup, WordItem } from '../types';
import { Icon } from './Icon';

interface Props {
  course: CourseGroup;
  record: WordItem;
}

const DEMO_CLIP_URL = 'https://media.w3.org/2010/05/sintel/trailer.mp4';

function formatTime(value: number): string {
  const minutes = Math.floor(value / 60);
  const seconds = Math.floor(value % 60);
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export const MovieClip: React.FC<Props> = ({ course, record }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const objectUrlRef = useRef<string | null>(null);
  const [localVideoUrl, setLocalVideoUrl] = useState('');
  const [useDemo, setUseDemo] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoError, setVideoError] = useState('');

  const source = localVideoUrl || course.videoUrl || (useDemo ? DEMO_CLIP_URL : '');
  const clipStart = record.clipStart ?? 0;
  const clipEnd = record.clipEnd;

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !source) return;
    video.pause();
    try {
      video.currentTime = clipStart;
    } catch {
      // Metadata may not be loaded yet; onLoadedMetadata applies the start time.
    }
  }, [clipStart, record.en, source]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !clipEnd) return;
    const handleTimeUpdate = () => {
      if (video.currentTime < clipEnd) return;
      video.pause();
      video.currentTime = clipStart;
      setIsPlaying(false);
    };
    video.addEventListener('timeupdate', handleTimeUpdate);
    return () => video.removeEventListener('timeupdate', handleTimeUpdate);
  }, [clipEnd, clipStart, source]);

  const playClip = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !source) return;
    setVideoError('');
    if (video.currentTime < clipStart || (clipEnd && video.currentTime >= clipEnd - 0.05)) {
      video.currentTime = clipStart;
    }
    try {
      await video.play();
    } catch {
      setVideoError('浏览器阻止了自动播放，请再次点击播放。');
    }
  }, [clipEnd, clipStart, source]);

  const togglePlayback = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void playClip();
    } else {
      video.pause();
    }
  }, [playClip]);

  const handleLocalVideo = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    setUseDemo(false);
    setLocalVideoUrl(url);
    setVideoError('');
  }, []);

  return (
    <section className="stage-movie" aria-label="影视片段">
      <div className="stage-movie__frame">
        {source ? (
          <video
            ref={videoRef}
            src={source}
            poster={course.posterUrl}
            playsInline
            preload="metadata"
            onClick={togglePlayback}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => setIsPlaying(false)}
            onLoadedMetadata={(event) => {
              try {
                event.currentTarget.currentTime = clipStart;
              } catch {
                // Ignore browsers that defer seeking until the first play.
              }
            }}
            onError={() => {
              setIsPlaying(false);
              setVideoError('片段无法加载，请更换为可播放的本地视频。');
            }}
          />
        ) : (
          <div className="stage-movie__empty">
            <span className="stage-movie__empty-icon">
              <Icon name="play" size={26} />
            </span>
            <strong>先看片段，再写出整句</strong>
            <p>这里不内置受版权保护的影视片段，请选择你有权使用的本地视频。</p>
            <div className="stage-movie__empty-actions">
              <label className="stage-movie__upload stage-movie__upload--primary">
                选择本地视频
                <input type="file" accept="video/*" onChange={handleLocalVideo} />
              </label>
              <button type="button" onClick={() => setUseDemo(true)}>
                使用开放授权演示片段
              </button>
            </div>
          </div>
        )}

        {source && !isPlaying && (
          <button
            type="button"
            className="stage-movie__play"
            onClick={playClip}
            aria-label="播放影视片段"
          >
            <Icon name="play" size={28} />
          </button>
        )}
      </div>

      <div className="stage-movie__bar">
        <div className="stage-movie__meta">
          <strong>{record.sceneTitle || course.title}</strong>
          <span>
            {formatTime(clipStart)}
            {clipEnd ? ` – ${formatTime(clipEnd)}` : ''}
          </span>
        </div>
        <div className="stage-movie__actions">
          {source && (
            <button type="button" onClick={playClip}>
              重播片段
            </button>
          )}
          <label className="stage-movie__upload">
            更换本地片段
            <input type="file" accept="video/*" onChange={handleLocalVideo} />
          </label>
        </div>
      </div>

      {videoError && <p className="stage-movie__error">{videoError}</p>}
      {useDemo && !localVideoUrl && (
        <p className="stage-movie__credit">
          演示片段：Sintel（Blender Foundation，CC BY 3.0），仅用于体验播放与听写流程。
        </p>
      )}
      {course.videoCredit && <p className="stage-movie__credit">{course.videoCredit}</p>}
    </section>
  );
};
