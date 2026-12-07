import { BrowserRouter } from 'react-router-dom';
import { FilterProvider } from './context/FilterContext';
import { AlertProvider } from './context/AlertContext';
import AppShell from './components/layout/AppShell';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <FilterProvider>
        <AlertProvider>
          <AppShell>
            <AppRoutes />
          </AppShell>
        </AlertProvider>
      </FilterProvider>
    </BrowserRouter>
  );
}
