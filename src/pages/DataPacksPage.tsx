import React from 'react';
import { Database } from 'lucide-react';
import { ModrinthContentPage } from '../components/ModrinthContentPage';

export const DataPacksPage: React.FC = () => {
  const categoryOptions = [
    { label: 'All', value: 'All' },
    { label: 'World Generation', value: 'worldgen' },
    { label: 'Structures', value: 'structures' },
    { label: 'Game Mechanics', value: 'mechanics' },
    { label: 'Quality of Life', value: 'quality-of-life' },
    { label: 'Weapons & Armor', value: 'weapons' },
    { label: 'Tweaks', value: 'tweaks' },
    { label: 'Adventure', value: 'adventure' },
  ];

  return (
    <ModrinthContentPage
      projectType="datapack"
      title="DATA PACKS DISCOVERY & MANAGER"
      subtitle="Expand your Minecraft worlds with new dimensions, terrain generators, custom recipes, and gameplay tweaks."
      officialUrl="https://modrinth.com/discover/datapacks"
      icon={Database}
      badgeText="Data Packs"
      categoryOptions={categoryOptions}
    />
  );
};