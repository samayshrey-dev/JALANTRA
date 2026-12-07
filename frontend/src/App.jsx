import { BrowserRouter } from 'react-router-dom';
import { PreferencesProvider } from './context/PreferencesContext';
import { ToastProvider } from './context/ToastContext';
import { FilterProvider } from './context/FilterContext';
import { AlertProvider } from './context/AlertContext';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <PreferencesProvider>
        <ToastProvider>
          <FilterProvider>
            <AlertProvider>
              <AppRoutes />
            </AlertProvider>
          </FilterProvider>
        </ToastProvider>
      </PreferencesProvider>
    </BrowserRouter>
  );
}
