import React from 'react';

const Breakdowns: React.FC = () => {
  return (
    <div className="rounded-sm border border-stroke bg-white p-6 shadow-default dark:border-strokedark dark:bg-boxdark">
      <h1 className="mb-4 text-xl font-bold text-black dark:text-white">
        Gestion des Pannes
      </h1>
      <p className="text-body dark:text-bodydark">
        Liste et suivi des pannes signalées.
      </p>
    </div>
  );
};

export default Breakdowns;
