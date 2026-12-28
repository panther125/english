import React from 'react';

interface Props {
  label?: string;
}

export const PageLoading: React.FC<Props> = ({ label = '正在加载…' }) => (
  <div className="jlb-page-loading" role="status" aria-live="polite">
    <span className="jlb-page-loading__spinner" aria-hidden="true" />
    <p>{label}</p>
  </div>
);
