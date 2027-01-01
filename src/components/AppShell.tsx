import React, { useState } from 'react';
import { Icon, type IconName } from './Icon';
import {
  getVoiceProfileLabel,
  SPEECH_ACCENTS,
  useVoiceSettings,
  type SpeechAccent,
} from '../hooks/useVoiceSettings';
import { useTheme } from '../hooks/useTheme';

export type AppView =
  | 'home'
  | 'courses'
  | 'analytics'
  | 'essays'
  | 'reader'
  | 'review'
  | 'wordbook'
  | 'notebook'
  | 'muted'
  | 'profile'
  | 'settings'
  | 'invite'
  | 'redeem'
  | 'help'
  | 'admin';

interface NavItem {
  view: AppView;
  label: string;
  icon: IconName;
}

const PRIMARY_NAV: NavItem[] = [
  { view: 'home', label: '主页', icon: 'home' },
  { view: 'courses', label: '我的课程包', icon: 'bookOpen' },
  { view: 'analytics', label: '成长分析', icon: 'chart' },
  { view: 'essays', label: '作文赏析', icon: 'edit' },
  { view: 'reader', label: '阅读端', icon: 'book' },
];

const STUDY_NAV: NavItem[] = [
  { view: 'review', label: '复习本', icon: 'bookmark' },
  { view: 'wordbook', label: '生词本', icon: 'book' },
  { view: 'notebook', label: '笔记本', icon: 'edit' },
  { view: 'muted', label: '免练词句', icon: 'eyeOff' },
];

const ADMIN_NAV: NavItem[] = [
  { view: 'admin', label: '上传句子', icon: 'upload' },
];

const MOBILE_NAV: NavItem[] = [
  { view: 'home', label: '主页', icon: 'home' },
  { view: 'courses', label: '课程', icon: 'bookOpen' },
  { view: 'essays', label: '作文赏析', icon: 'edit' },
  { view: 'analytics', label: '成长', icon: 'chart' },
  { view: 'profile', label: '我的', icon: 'user' },
];

const PAGE_TITLES: Record<AppView, string> = {
  home: '主页',
  courses: '我的课程包',
  analytics: '成长分析',
  essays: '作文赏析',
  reader: '阅读端',
  review: '复习本',
  wordbook: '生词本',
  notebook: '笔记本',
  muted: '免练词句',
  profile: '个人主页',
  settings: '设置',
  invite: '邀请好友',
  redeem: '兑换码',
  help: '帮助与反馈',
  admin: '管理员上传',
};

interface Props {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  coins: number;
  children: React.ReactNode;
}

export const AppShell: React.FC<Props> = ({ currentView, onNavigate, coins, children }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const { theme, cycleTheme } = useTheme();
  const { voiceAccent, voiceGender, setVoiceProfile, isSupported } = useVoiceSettings();

  const navigate = (view: AppView) => {
    onNavigate(view);
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
  };

  const themeLabel =
    theme === 'system' ? '跟随系统' : theme === 'light' ? '浅色模式' : '深色模式';
  const themeIcon: IconName = theme === 'system' ? 'monitor' : theme === 'light' ? 'sun' : 'moon';

  const renderNavGroup = (label: string, items: NavItem[]) => (
    <div className="jlb-sidebar__group">
      {!collapsed && <div className="jlb-sidebar__group-label">{label}</div>}
      {items.map((item) => (
        <button
          key={item.view}
          type="button"
          className={`jlb-sidebar__item${currentView === item.view ? ' is-active' : ''}`}
          onClick={() => navigate(item.view)}
          title={collapsed ? item.label : undefined}
        >
          <Icon name={item.icon} size={17} />
          {!collapsed && <span>{item.label}</span>}
        </button>
      ))}
    </div>
  );

  return (
    <div className={`workspace-shell${collapsed ? ' is-collapsed' : ''}`}>
      {mobileMenuOpen && (
        <button
          type="button"
          className="jlb-sidebar-backdrop"
          aria-label="关闭导航"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <aside className={`jlb-sidebar${mobileMenuOpen ? ' is-mobile-open' : ''}`}>
        <div className="jlb-sidebar__brand">
          <button
            type="button"
            className="jlb-brand"
            onClick={() => navigate('home')}
            aria-label="句乐部主页"
          >
            <img
              src={`${import.meta.env.BASE_URL}favicon.svg`}
              alt=""
              width={30}
              height={30}
            />
            {!collapsed && <span>句乐部</span>}
          </button>
          {!collapsed && (
            <button
              type="button"
              className="jlb-icon-button jlb-sidebar__collapse"
              onClick={() => setCollapsed(true)}
              aria-label="收起侧边栏"
              title="收起侧边栏"
            >
              <Icon name="chevronLeft" size={16} />
            </button>
          )}
        </div>

        {collapsed && (
          <button
            type="button"
            className="jlb-icon-button jlb-sidebar__expand"
            onClick={() => setCollapsed(false)}
            aria-label="展开侧边栏"
            title="展开侧边栏"
          >
            <Icon name="chevronRight" size={16} />
          </button>
        )}

        <nav className="jlb-sidebar__nav" aria-label="主导航">
          <div className="jlb-sidebar__group jlb-sidebar__group--primary">
            {PRIMARY_NAV.map((item) => (
              <button
                key={item.view}
                type="button"
                className={`jlb-sidebar__item${currentView === item.view ? ' is-active' : ''}`}
                onClick={() => navigate(item.view)}
                title={collapsed ? item.label : undefined}
              >
                <Icon name={item.icon} size={17} />
                {!collapsed && <span>{item.label}</span>}
              </button>
            ))}
          </div>
          {renderNavGroup('学习积累', STUDY_NAV)}
          {renderNavGroup('管理', ADMIN_NAV)}
        </nav>

        <div className="jlb-sidebar__footer">
          {!collapsed && (
            <button type="button" className="jlb-wallet" onClick={() => navigate('profile')}>
              <span className="jlb-wallet__icon">
                <Icon name="wallet" size={16} />
              </span>
              <span className="jlb-wallet__text">
                <small>学习金币</small>
                <strong>{coins}</strong>
              </span>
              <Icon name="chevronRight" size={14} />
            </button>
          )}

          {!collapsed && (
            <label
              className="jlb-sidebar__voice"
              title={`当前发音：${getVoiceProfileLabel(voiceAccent, voiceGender)}`}
            >
              <Icon name="play" size={15} />
              <select
                aria-label="切换发音语言与音色"
                value={`${voiceAccent}:${voiceGender}`}
                disabled={!isSupported}
                onChange={(event) => {
                  const [accent, gender] = event.target.value.split(':') as [
                    SpeechAccent,
                    'female' | 'male',
                  ];
                  setVoiceProfile(accent, gender);
                }}
              >
                {SPEECH_ACCENTS.flatMap((accent) => [
                  <option key={`${accent.value}:female`} value={`${accent.value}:female`}>
                    {accent.short}女声
                  </option>,
                  <option key={`${accent.value}:male`} value={`${accent.value}:male`}>
                    {accent.short}男声
                  </option>,
                ])}
              </select>
            </label>
          )}

          <div className="jlb-sidebar__footer-actions">
            <button
              type="button"
              className="jlb-sidebar__footer-button"
              onClick={cycleTheme}
              title={themeLabel}
            >
              <Icon name={themeIcon} size={16} />
              {!collapsed && <span>{themeLabel}</span>}
            </button>
            <button
              type="button"
              className="jlb-icon-button"
              onClick={() => navigate('settings')}
              aria-label="设置"
              title="设置"
            >
              <Icon name="settings" size={16} />
            </button>
          </div>

          <div className="jlb-user-wrap">
            {userMenuOpen && !collapsed && (
              <div className="jlb-user-menu">
                <button type="button" onClick={() => navigate('profile')}>
                  <Icon name="user" size={15} />
                  个人主页
                </button>
                <button type="button" onClick={() => navigate('invite')}>
                  <Icon name="gift" size={15} />
                  邀请好友
                </button>
                <button type="button" onClick={() => navigate('redeem')}>
                  <Icon name="ticket" size={15} />
                  兑换码
                </button>
                <button type="button" onClick={() => navigate('help')}>
                  <Icon name="help" size={15} />
                  帮助与反馈
                </button>
              </div>
            )}
            <button
              type="button"
              className="jlb-user"
              onClick={() => (collapsed ? navigate('profile') : setUserMenuOpen((open) => !open))}
              aria-expanded={userMenuOpen}
              title={collapsed ? '个人主页' : undefined}
            >
              <span className="jlb-avatar">学</span>
              {!collapsed && (
                <>
                  <span className="jlb-user__text">
                    <strong>本地学习者</strong>
                    <small>离线学习空间</small>
                  </span>
                  <Icon name="chevronDown" size={14} />
                </>
              )}
            </button>
          </div>
        </div>
      </aside>

      <div className="jlb-main-column">
        <header className="jlb-mobile-header">
          <button
            type="button"
            className="jlb-icon-button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="打开导航"
          >
            <Icon name="menu" size={20} />
          </button>
          <div className="jlb-mobile-header__title">{PAGE_TITLES[currentView]}</div>
          <button
            type="button"
            className="jlb-icon-button"
            onClick={() => navigate('settings')}
            aria-label="设置"
          >
            <Icon name="settings" size={19} />
          </button>
        </header>

        <main className="jlb-workspace" id="workspace-scroll">
          {children}
        </main>
      </div>

      <nav className="jlb-mobile-nav" aria-label="移动端导航">
        {MOBILE_NAV.map((item) => (
          <button
            key={item.view}
            type="button"
            className={`jlb-mobile-nav__item${currentView === item.view ? ' is-active' : ''}`}
            onClick={() => navigate(item.view)}
          >
            <Icon name={item.icon} size={20} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
};
