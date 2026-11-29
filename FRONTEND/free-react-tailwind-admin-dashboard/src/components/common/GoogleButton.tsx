import React from 'react';
import { GoogleLogin, CredentialResponse } from '@react-oauth/google';

interface GoogleButtonProps {
  onSuccess: (response: CredentialResponse) => void;
  onError: () => void;
}

/** Google n'accepte que localhost ou un site en HTTPS : une adresse comme http://192.168.x.x est refusée */
const isOriginAccepted = () =>
  window.location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(window.location.hostname);

const GoogleButton: React.FC<GoogleButtonProps> = ({ onSuccess, onError }) => (
  <div className="my-6 flex w-full justify-center">
    {isOriginAccepted() ? (
      <GoogleLogin
        onSuccess={onSuccess}
        onError={onError}
        shape="pill"
        size="medium"
        theme="outline"
        locale="fr"
        text="continue_with"
        width="240"
      />
    ) : (
      <p className="rounded-full border border-gray-300 px-4 py-2 text-center text-xs text-body dark:border-strokedark dark:text-bodydark">
        Connexion Google indisponible sur cette adresse
      </p>
    )}
  </div>
);

export default GoogleButton;
