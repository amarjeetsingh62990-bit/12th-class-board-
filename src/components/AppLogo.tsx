import React from 'react';
import appLogo from '../assets/app-logo.svg';

interface AppLogoProps {
  className?: string;
}

export const APP_NAME = 'Class 12 Board Excellence';

export const AppLogo: React.FC<AppLogoProps> = ({ className = 'w-10 h-10' }) => {
  return (
    <img
      src={appLogo}
      alt="Class 12 Board Excellence Logo"
      className={`rounded-full object-cover select-none ${className}`}
    />
  );
};
