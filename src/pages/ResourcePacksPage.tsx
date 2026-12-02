import React from 'react';
import { Palette } from 'lucide-react';
import { ModrinthContentPage } from '../components/ModrinthContentPage';

export const ResourcePacksPage: React.FC = () => {
  const categoryOptions = [
    { label: 'All', value: 'All' },
    { label: 'Faithful', value: 'faithful' },
    { label: 'Realistic', value: 'realistic' },
    { label: 'Medieval', value: 'medieval' },
    { label: 'Steampunk', value: 'steampunk' },
    { label: 'Futuristic', value: 'futuristic' },
    { label: 'Simplistic', value: 'simplistic' },
    { label: 'Combat / PvP', value: 'combat' },
    { label: 'Themed', value: 'themed' },
  ];

  const resolutionOptions = [
    { label: 'All Resolutions', value: 'all' },
    { label: '16x (Default)', value: '16x' },
    { label: '32x', value: '32x' },
    { label: '64x', value: '64x' },
    { label: '128x (HD)', value: '128x' },
    { label: '256x (Ultra)', value: '256x' },
    { label: '512x+', value: '512x' },
  ];

  return (
    <ModrinthContentPage
      projectType="resourcepack"
      title="RESOURCE PACKS DISCOVERY & MANAGER"
      subtitle="Browse and 1-click install high-definition textures, custom models, and sound packs from Modrinth."
      officialUrl="https://modrinth.com/discover/resourcepacks"
      icon={Palette}
      badgeText="Resource Packs"
      categoryOptions={categoryOptions}
      resolutionOptions={resolutionOptions}
    />
  );
};