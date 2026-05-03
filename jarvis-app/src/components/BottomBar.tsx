import type { TabId } from '../lib/types';

const navItems: { id: TabId; label: string; icon: string }[] = [
  { id: 'dashboard', label: 'Home', icon: 'M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z M9 22V12h6v10' },
  { id: 'chat', label: 'Chat', icon: 'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z' },
  { id: 'tasks', label: 'Tasks', icon: 'M9 11l3 3L22 4 M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11' },
  { id: 'prayers', label: 'Prayers', icon: 'M12 2a10 10 0 100 20 10 10 0 000-20zM12 6v6l4 2' },
  { id: 'schedule', label: 'Schedule', icon: 'M3 4h18v18H3zM16 2v4M8 2v4M3 10h18' },
];

interface Props {
  activeTab: TabId;
  onSwitchTab: (tab: TabId) => void;
}

export default function BottomBar({ activeTab, onSwitchTab }: Props) {
  return (
    <nav className="bottom-bar">
      {navItems.map((item) => (
        <button
          key={item.id}
          className={`bottom-btn ${activeTab === item.id ? 'active' : ''}`}
          onClick={() => onSwitchTab(item.id)}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d={item.icon} />
          </svg>
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}
