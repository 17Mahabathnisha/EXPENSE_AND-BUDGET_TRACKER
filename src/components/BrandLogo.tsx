import React from 'react';

interface BrandLogoProps {
  className?: string;
  size?: number;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ className = '', size = 34 }) => {
  const paddingClass = size <= 22 ? 'p-0.5 rounded' : 'p-1 rounded-lg';

  return (
    <span
      className={`inline-flex items-center justify-center bg-white border border-slate-200/90 dark:border-slate-700 shrink-0 ${paddingClass} ${className}`}
      style={{ width: size, height: size }}
    >
      <img
        src="/assets/aistudio/company_logo_b2e52a01.png"
        alt="Define InfoTech Pvt Ltd Logo"
        className="w-full h-full object-contain"
      />
    </span>
  );
};
