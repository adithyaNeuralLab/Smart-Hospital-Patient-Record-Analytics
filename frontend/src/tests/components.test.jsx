import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import KpiCard from '../components/KpiCard';
import StatusBadge from '../components/StatusBadge';
import Pagination from '../components/Pagination';
import FiltersBar from '../components/FiltersBar';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';
import Login from '../pages/Login';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { ThemeProvider } from '../context/ThemeContext';
import { I18nProvider, useI18n } from '../context/I18nContext';
import ChatbotWidget from '../components/ChatbotWidget';
import AiClinicalSuite from '../pages/AiClinicalSuite';
import { Users } from 'lucide-react';

describe('Frontend UI & Accessibility Components', () => {
  it('renders KpiCard with title, value, and subtitle', () => {
    render(<KpiCard title="Total Patients" value="200" subtitle="Active records" icon={Users} color="blue" />);
    expect(screen.getByText('Total Patients')).toBeInTheDocument();
    expect(screen.getByText('200')).toBeInTheDocument();
    expect(screen.getByText('Active records')).toBeInTheDocument();
  });

  it('renders StatusBadge variants', () => {
    render(
      <div>
        <StatusBadge status="Normal" />
        <StatusBadge status="Critical" />
        <StatusBadge status="Paid" />
      </div>
    );
    expect(screen.getByText('Normal')).toBeInTheDocument();
    expect(screen.getByText('Critical')).toBeInTheDocument();
    expect(screen.getByText('Paid')).toBeInTheDocument();
  });

  it('Pagination triggers page changes and disables boundaries', () => {
    const onPageChange = vi.fn();
    render(<Pagination page={1} pages={5} total={50} onPageChange={onPageChange} />);
    const nextBtn = screen.getByRole('button', { name: 'Next page' });
    const prevBtn = screen.getByRole('button', { name: 'Previous page' });
    expect(prevBtn).toBeDisabled();
    fireEvent.click(nextBtn);
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('FiltersBar calls onFilterChange and onReset', () => {
    const onFilterChange = vi.fn();
    const onReset = vi.fn();
    render(<FiltersBar filters={{}} onFilterChange={onFilterChange} onReset={onReset} />);

    fireEvent.change(screen.getByLabelText('Gender'), { target: { value: 'Female' } });
    expect(onFilterChange).toHaveBeenCalledWith('gender', 'Female');

    fireEvent.click(screen.getByRole('button', { name: /Reset Filters/i }));
    expect(onReset).toHaveBeenCalledOnce();
  });

  it('Modal uses native <dialog> and closes on button click', () => {
    const onClose = vi.fn();
    render(
      <Modal isOpen={true} onClose={onClose} title="Test Modal">
        <p>Dialog Content</p>
      </Modal>
    );
    expect(screen.getByText('Test Modal')).toBeInTheDocument();
    expect(screen.getByText('Dialog Content')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('ConfirmModal triggers onConfirm and onClose', () => {
    const onClose = vi.fn();
    const onConfirm = vi.fn();
    render(
      <ConfirmModal isOpen={true} onClose={onClose} onConfirm={onConfirm} title="Delete Record" message="Confirm?" />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onConfirm).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('Login supports Sign In & Patient Sign Up tabs, password toggle, and demo quick-fill', () => {
    render(
      <MemoryRouter>
        <ThemeProvider>
          <AuthProvider>
            <ToastProvider>
              <Login />
            </ToastProvider>
          </AuthProvider>
        </ThemeProvider>
      </MemoryRouter>
    );

    // Initially empty password (never pre-filled admin password by default)
    const passwordInput = screen.getByLabelText(/Password/i, { selector: 'input' });
    expect(passwordInput).toHaveAttribute('type', 'password');
    expect(passwordInput).toHaveValue('');

    // Password visibility toggle updates aria-pressed
    const toggleBtn = screen.getByRole('button', { name: 'Show password' });
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(toggleBtn);
    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'true');

    // Quick-fill Admin demo account
    fireEvent.click(screen.getByRole('button', { name: 'Admin' }));
    expect(screen.getByLabelText(/Email Address/i)).toHaveValue('admin@smarthospital.com');

    // Switch to Patient Sign Up tab
    fireEvent.click(screen.getByRole('tab', { name: /Patient Sign Up/i }));
    expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();
  });

  it('I18nProvider switches between English, Kannada, and Hindi translations', () => {
    const Harness = () => {
      const { lang, setLang, t } = useI18n();
      return (
        <div>
          <span data-testid="app-title">{t('appName')}</span>
          <span data-testid="nav-dash">{t('nav.dashboard')}</span>
          <button type="button" onClick={() => setLang('kn')}>KN</button>
          <button type="button" onClick={() => setLang('hi')}>HI</button>
          <span data-testid="lang">{lang}</span>
        </div>
      );
    };
    render(
      <I18nProvider>
        <Harness />
      </I18nProvider>
    );
    expect(screen.getByTestId('nav-dash')).toHaveTextContent('Dashboard');
    fireEvent.click(screen.getByRole('button', { name: 'KN' }));
    expect(screen.getByTestId('lang')).toHaveTextContent('kn');
    fireEvent.click(screen.getByRole('button', { name: 'HI' }));
    expect(screen.getByTestId('lang')).toHaveTextContent('hi');
  });

  it('ChatbotWidget opens panel and shows suggested medical prompts', () => {
    render(
      <MemoryRouter>
        <ChatbotWidget />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('button', { name: /Open AI Medical Assistant/i }));
    expect(screen.getByLabelText('AI Medical Chatbot')).toBeInTheDocument();
    expect(screen.getByText(/Show my upcoming appointments/i)).toBeInTheDocument();
  });

  it('AiClinicalSuite switches between CDSS and Research Imaging tabs', () => {
    render(
      <ToastProvider>
        <AiClinicalSuite />
      </ToastProvider>
    );
    expect(screen.getByText(/Patient Clinical Inputs/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Research Imaging/i }));
    expect(screen.getByText(/Research Radiology Upload/i)).toBeInTheDocument();
  });
});
