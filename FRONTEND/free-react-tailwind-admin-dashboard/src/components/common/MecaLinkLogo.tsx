import { LuZap } from "react-icons/lu";
import React from 'react';
import { Link } from 'react-router-dom';

interface MecaLinkLogoProps {
  className?: string;
}

export const MecaLinkLogo: React.FC<MecaLinkLogoProps> = ({ className = '' }) => {
  return (
    <Link
      to="/"
      id="mecalink-logo"
      className={`inline-flex items-center gap-2.5 select-none transition hover:opacity-90 ${className}`}
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-white shadow-md">
        <LuZap aria-hidden="true" className="h-6 w-6" />
      </span>
      <span className="text-2xl font-extrabold tracking-tight text-primary">
        MecaLink
      </span>
    </Link>
  );
};

export default MecaLinkLogo;
