import { Menu, Bell, Search, Sun, Moon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useTheme } from '../../context/ThemeContext';

interface HeaderProps {
    onMenuToggle: () => void;
}

export default function Header({ onMenuToggle }: HeaderProps) {
    const { currentUser } = useAuth();
    const { activities } = useData();
    const { theme, toggleTheme } = useTheme();
    const recentCount = activities.filter(a => {
        const diff = Date.now() - new Date(a.timestamp).getTime();
        return diff < 24 * 60 * 60 * 1000;
    }).length;

    return (
        <header className="header">
            <div className="header__left">
                <button className="header__menu-btn" onClick={onMenuToggle}>
                    <Menu size={22} />
                </button>
                <div className="header__search">
                    <Search size={18} />
                    <input type="text" placeholder="Search..." className="header__search-input" />
                </div>
            </div>
            <div className="header__right">
                <button
                    className="header__notification"
                    onClick={toggleTheme}
                    title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
                >
                    {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
                </button>
                <button className="header__notification">
                    <Bell size={20} />
                    {recentCount > 0 && <span className="header__badge">{recentCount}</span>}
                </button>
                <div className="header__profile">
                    <div className="header__avatar">
                        {currentUser?.name?.charAt(0) || 'U'}
                    </div>
                    <div className="header__info">
                        <span className="header__name">{currentUser?.name}</span>
                        <span className="header__role">{currentUser?.designation}</span>
                    </div>
                </div>
            </div>
        </header>
    );
}
