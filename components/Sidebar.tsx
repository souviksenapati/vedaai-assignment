'use client';

import { useState } from 'react';
import {
  LayoutGrid,
  Users,
  FileText,
  BookOpen,
  Clock,
  Settings,
  Sparkles,
  ChevronRight,
  PanelLeftClose,
  PanelLeft,
} from 'lucide-react';

interface SidebarProps {
  collapsed?: boolean;
  onToggle?: () => void;
  activeItem?: string;
}

const navItems = [
  { id: 'home', label: 'Home', icon: LayoutGrid },
  { id: 'classroom', label: 'My Classroom', icon: Users },
  { id: 'assignments', label: 'Assignments', icon: FileText },
  { id: 'exams', label: 'Exams', icon: BookOpen },
  { id: 'library', label: 'My Library', icon: Clock },
];

export default function Sidebar({ collapsed = false, onToggle, activeItem = 'exams' }: SidebarProps) {
  return (
    <aside
      className={`
        flex flex-col bg-white border-r border-gray-200 h-full
        transition-all duration-300 ease-in-out
        ${collapsed ? 'w-[60px]' : 'w-[230px]'}
      `}
      style={{ minHeight: '100vh' }}
    >
      {/* Logo */}
      <div className={`flex items-center gap-3 p-4 ${collapsed ? 'justify-center' : ''}`}>
        <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center flex-shrink-0">
          <span className="text-white font-bold text-sm">V</span>
        </div>
        {!collapsed && (
          <span className="font-bold text-lg text-gray-900 tracking-tight">VedaAI</span>
        )}
        {!collapsed && onToggle && (
          <button
            onClick={onToggle}
            className="ml-auto text-gray-400 hover:text-gray-700 transition-colors"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose size={18} />
          </button>
        )}
        {collapsed && onToggle && (
          <button
            onClick={onToggle}
            className="text-gray-400 hover:text-gray-700 transition-colors"
            aria-label="Expand sidebar"
          >
            <PanelLeft size={18} />
          </button>
        )}
      </div>

      {/* AI Toolkit Button */}
      <div className={`px-3 mb-4 ${collapsed ? 'px-2' : ''}`}>
        <button
          className={`
            flex items-center gap-2 w-full rounded-full py-2.5 font-medium text-sm
            bg-gray-900 text-white hover:bg-gray-800 transition-all duration-200
            ${collapsed ? 'justify-center px-2' : 'px-4'}
          `}
          style={{
            background: 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)',
          }}
        >
          <Sparkles size={15} className="text-orange-400 flex-shrink-0" />
          {!collapsed && <span>AI Teacher's Toolkit</span>}
        </button>
      </div>

      {/* Nav Items */}
      <nav className="flex-1 px-2 space-y-0.5">
        {navItems.map(({ id, label, icon: Icon }) => {
          const isActive = id === activeItem;
          return (
            <button
              key={id}
              className={`
                flex items-center gap-3 w-full rounded-lg py-2.5 text-sm
                transition-all duration-200 text-left
                ${collapsed ? 'px-2 justify-center' : 'px-3'}
                ${isActive
                  ? 'bg-gray-100 text-gray-900 font-medium'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }
              `}
              title={collapsed ? label : undefined}
            >
              <Icon size={17} className={isActive ? 'text-gray-900' : 'text-gray-500'} />
              {!collapsed && <span>{label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Bottom Section */}
      <div className={`p-3 space-y-2 border-t border-gray-100 ${collapsed ? 'px-2' : ''}`}>
        {/* Settings */}
        <button
          className={`
            flex items-center gap-3 w-full rounded-lg py-2 text-sm text-gray-600
            hover:bg-gray-50 transition-colors
            ${collapsed ? 'px-2 justify-center' : 'px-3'}
          `}
          title={collapsed ? 'Settings' : undefined}
        >
          <Settings size={17} className="text-gray-500" />
          {!collapsed && <span>Settings</span>}
        </button>

        {/* School Card */}
        {!collapsed && (
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
            <div className="w-9 h-9 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0 overflow-hidden border-2 border-white shadow-sm">
              <span className="text-xs font-bold text-gray-600">DPS</span>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-900 truncate">Delhi Public School</p>
              <p className="text-xs text-gray-500 truncate">Bokaro Steel City</p>
            </div>
          </div>
        )}
        {collapsed && (
          <div className="flex justify-center">
            <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
              <span className="text-xs font-bold text-gray-600">D</span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
