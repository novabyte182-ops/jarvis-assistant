import { useState, useCallback } from 'react';
import type { TabId, AppSettings } from './lib/types';
import { loadSettings, saveSettings } from './lib/settings';
import Sidebar from './components/Sidebar';
import BottomBar from './components/BottomBar';
import Dashboard from './components/Dashboard';
import Chat from './components/Chat';
import Tasks from './components/Tasks';
import Prayers from './components/Prayers';
import Schedule from './components/Schedule';
import SettingsModal from './components/SettingsModal';
import ToastContainer from './components/Toast';
import { useToast } from './hooks/useToast';
import './index.css';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [showSettings, setShowSettings] = useState(false);
  const { toasts, showToast } = useToast();

  const switchTab = useCallback((tab: string) => {
    setActiveTab(tab as TabId);
  }, []);

  const handleSaveSettings = useCallback((newSettings: AppSettings) => {
    setSettings(newSettings);
    saveSettings(newSettings);
    showToast('Settings saved successfully', 'success');
  }, [showToast]);

  return (
    <div className="app">
      <Sidebar activeTab={activeTab} onSwitchTab={switchTab} onOpenSettings={() => setShowSettings(true)} />

      <main className="main-content">
        {activeTab === 'dashboard' && <Dashboard settings={settings} onSwitchTab={switchTab} />}
        {activeTab === 'chat' && <Chat />}
        {activeTab === 'tasks' && <Tasks showToast={showToast} />}
        {activeTab === 'prayers' && <Prayers settings={settings} />}
        {activeTab === 'schedule' && <Schedule settings={settings} />}
      </main>

      <BottomBar activeTab={activeTab} onSwitchTab={switchTab} />

      {showSettings && (
        <SettingsModal
          settings={settings}
          onSave={handleSaveSettings}
          onClose={() => setShowSettings(false)}
        />
      )}

      <ToastContainer toasts={toasts} />
    </div>
  );
}
