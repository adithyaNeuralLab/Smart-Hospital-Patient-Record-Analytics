import React from 'react';
import { useNavigate } from 'react-router-dom';

const NotFound = () => {
  const navigate = useNavigate();
  return (
    <div className="flex h-96 flex-col items-center justify-center text-center">
      <h1 className="text-4xl font-extrabold text-slate-900 dark:text-white">404</h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        The requested hospital page could not be found.
      </p>
      <button
        type="button"
        onClick={() => navigate('/')}
        className="mt-4 rounded-lg bg-hospital-600 px-4 py-2 text-xs font-semibold text-white hover:bg-hospital-700"
      >
        Return to Dashboard
      </button>
    </div>
  );
};

export default NotFound;
