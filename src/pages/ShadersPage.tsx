import React from 'react';
import { Flame } from 'lucide-react';
import { ModrinthContentPage } from '../components/ModrinthContentPage';

export const ShadersPage: React.FC = () => {
  const categoryOptions = [
    { label: 'All', value: 'All' },
    { label: 'Realistic', value: 'realistic' },
    { label: 'Fantasy', value: 'fantasy' },
    { label: 'Vanilla-like', value: 'vanilla-like' },
    { label: 'Potato / Low-End', value: 'potato' },
    { label: 'PBR / Normal Maps', value: 'pbr' },
    { label: 'Path Traced', value: 'ray-tracing' },
  ];

  const loaderOptions = [
    { label: 'Iris Shaders (Recommended)', value: 'iris' },
    { label: 'All Shader Engines', value: 'all' },
    { label: 'OptiFine', value: 'optifine' },
    { label: 'Canvas', value: 'canvas' },
  ];

  return (
    <ModrinthContentPage
      projectType="shader"
      title="SHADERS DISCOVERY & MANAGER"
      subtitle="Experience photorealistic atmospheric lighting, godrays, waving water, and ray-traced shadows."
      officialUrl="https://modrinth.com/discover/shaders"
      icon={Flame}
      badgeText="Shaders"
      categoryOptions={categoryOptions}
      loaderOptions={loaderOptions}
      defaultLoader="iris"
    />
  );
};