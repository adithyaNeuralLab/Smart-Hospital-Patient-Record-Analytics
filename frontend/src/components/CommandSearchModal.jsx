import React, { useState, useEffect, useId } from 'react';
import { useNavigate } from 'react-router-dom';
import Modal from './Modal';
import { getPatientsApi, getDoctorsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Search, Users, Stethoscope, ArrowRight } from 'lucide-react';

const CommandSearchModal = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const { isStaff } = useAuth();
  const [query, setQuery] = useState('');
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(false);
  const inputId = useId();

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      return;
    }

    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const [pRes, dRes] = await Promise.all([
          getPatientsApi({ limit: 5, search: query }),
          isStaff ? getDoctorsApi({ limit: 4, search: query }) : Promise.resolve({ data: { doctors: [] } }),
        ]);
        if (!active) return;
        setPatients(pRes.data.patients || []);
        setDoctors(dRes.data.doctors || []);
      } catch {
        // Ignore transient errors
      } finally {
        if (active) setLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, isOpen, isStaff]);

  const goTo = (path) => {
    onClose();
    navigate(path);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Quick Hospital Search" maxWidth="max-w-xl">
      <div className="space-y-4">
        <div className="relative">
          <label htmlFor={inputId} className="visually-hidden">
            Search patients, doctors, or modules
          </label>
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input
            id={inputId}
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search patient name, PAT-ID, phone, or doctor..."
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-4 py-2.5 text-xs text-slate-800 dark:text-slate-100"
          />
        </div>

        {loading ? (
          <p className="text-xs text-slate-500 py-4 text-center">Searching records...</p>
        ) : (
          <div className="space-y-4">
            {patients.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  Patients
                </p>
                <div className="space-y-1">
                  {patients.map((p) => (
                    <button
                      key={p._id}
                      type="button"
                      onClick={() => goTo(`/patients/${p._id}`)}
                      className="w-full flex items-center justify-between rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 px-3 py-2 text-left text-xs hover:border-hospital-400 transition-colors"
                    >
                      <div>
                        <span className="font-mono font-bold text-hospital-700 dark:text-hospital-400 mr-2">
                          {p.patientId}
                        </span>
                        <span className="font-semibold text-slate-800 dark:text-slate-100">
                          {p.firstName} {p.lastName}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 ml-2">• {p.city}</span>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isStaff && doctors.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1">
                  <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
                  Doctors
                </p>
                <div className="space-y-1">
                  {doctors.map((d) => (
                    <button
                      key={d._id}
                      type="button"
                      onClick={() => goTo('/doctors')}
                      className="w-full flex items-center justify-between rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 px-3 py-2 text-left text-xs hover:border-hospital-400 transition-colors"
                    >
                      <div>
                        <span className="font-mono font-bold text-purple-700 dark:text-purple-400 mr-2">
                          {d.doctorId}
                        </span>
                        <span className="font-semibold text-slate-800 dark:text-slate-100">
                          Dr. {d.firstName} {d.lastName}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 ml-2">• {d.department}</span>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {patients.length === 0 && doctors.length === 0 && (
              <p className="text-xs text-slate-500 py-4 text-center">No matching patients or doctors found.</p>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};

export default CommandSearchModal;
