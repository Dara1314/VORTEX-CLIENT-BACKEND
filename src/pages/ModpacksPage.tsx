import React from 'react';
import { PackageOpen } from 'lucide-react';
import { ModrinthContentPage } from '../components/ModrinthContentPage';

export const ModpacksPage: React.FC = () => {
  const categoryOptions = [
    { label: 'All', value: 'All' },
    { label: 'Optimization', value: 'optimization' },
    { label: 'Adventure', value: 'adventure' },
    { label: 'Technology', value: 'technology' },
    { label: 'Magic', value: 'magic' },
    { label: 'Quests', value: 'quests' },
    { label: 'Hardcore', value: 'hardcore' },
    { label: 'Multiplayer', value: 'multiplayer' },
  ];

  const loaderOptions = [
    { label: 'Fabric (Recommended)', value: 'fabric' },
    { label: 'All Loaders', value: 'all' },
    { label: 'Forge', value: 'forge' },
    { label: 'NeoForge', value: 'neoforge' },
    { label: 'Quilt', value: 'quilt' },
  ];

  return (
    <ModrinthContentPage
      projectType="modpack"
      title="MODPACKS DISCOVERY & PROFILES"
      subtitle="Complete curated Minecraft modpacks. 1-click install automatically generates an active launcher profile."
      officialUrl="https://modrinth.com/discover/modpacks"
      icon={PackageOpen}
      badgeText="Modpacks"
      categoryOptions={categoryOptions}
      loaderOptions={loaderOptions}
      defaultLoader="fabric"
    />
  );
};