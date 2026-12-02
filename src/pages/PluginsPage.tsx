import React from 'react';
import { Plug } from 'lucide-react';
import { ModrinthContentPage } from '../components/ModrinthContentPage';

export const PluginsPage: React.FC = () => {
  const categoryOptions = [
    { label: 'All', value: 'All' },
    { label: 'Admin Tools', value: 'admin-tools' },
    { label: 'Economy', value: 'economy' },
    { label: 'Protection & Griefing', value: 'protection' },
    { label: 'Chat & Communication', value: 'chat' },
    { label: 'Minigames', value: 'minigames' },
    { label: 'World Management', value: 'world-management' },
    { label: 'Utility', value: 'utility' },
  ];

  const loaderOptions = [
    { label: 'Paper (Recommended)', value: 'paper' },
    { label: 'All Server Software', value: 'all' },
    { label: 'Purpur', value: 'purpur' },
    { label: 'Spigot', value: 'spigot' },
    { label: 'Velocity', value: 'velocity' },
    { label: 'BungeeCord', value: 'bungeecord' },
  ];

  return (
    <ModrinthContentPage
      projectType="plugin"
      title="SERVER PLUGINS DISCOVERY & MANAGER"
      subtitle="Discover and install high-performance server plugins for Paper, Purpur, Spigot, and Velocity proxies."
      officialUrl="https://modrinth.com/discover/plugins"
      icon={Plug}
      badgeText="Plugins"
      categoryOptions={categoryOptions}
      loaderOptions={loaderOptions}
      defaultLoader="paper"
    />
  );
};