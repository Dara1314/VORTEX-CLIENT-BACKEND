const path = require('path');
const { DatabaseService } = require(path.resolve(__dirname, '../dist-electron/database/db.js'));

async function seed() {
  const db = new DatabaseService();
  await db.init();

  const cherry = db.queryOne('SELECT * FROM capes WHERE id = ?', ['cape_cherry_blossom']);
  if (!cherry) {
    db.run(
      'INSERT INTO capes (id, name, description, price_coins, category, texture_url, preview_url, author, is_exclusive, currency, rarity, featured, active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        'cape_cherry_blossom',
        'Cherry Blossom Cape',
        'Cherry Grove Edition exclusive cape with falling sakura petals and soft pink aura.',
        5000,
        'Seasonal',
        '/capes/textures/cape_cherry_blossom.png',
        '/capes/previews/cape_cherry_blossom.png',
        'VORTEX STUDIO',
        1,
        'COIN',
        'Legendary',
        1,
        1,
        new Date().toISOString()
      ]
    );
    console.log('Inserted cape_cherry_blossom');
  }

  const itemsToAdd = [
    {
      id: 'prod_cape_cherry_blossom',
      name: 'Cherry Blossom Cape',
      category: 'capes',
      price: 5000,
      badge: 'CHERRY GROVE',
      image_url: '/capes/previews/cape_cherry_blossom.png',
      desc: 'Official Cherry Grove Edition cape with gently drifting pink sakura petals and floral shimmer.',
      features: ['Animated Petal Physics', 'Soft Pink Ambient Aura', 'OptiFine & Fabric Visible']
    },
    {
      id: 'prod_pet_cherry_fox',
      name: 'Cherry Blossom Fox Pet',
      category: 'pets',
      price: 25000,
      badge: '3D PET',
      image_url: 'https://images.unsplash.com/photo-1516934024742-b461fba47600?w=400&q=80',
      desc: 'Loyal miniature white fox adorned with cherry blossom wreaths that follows your steps.',
      features: ['Companion Follow AI', 'Sitting & Sleeping Emotes', 'Interactive Petting Sound']
    },
    {
      id: 'prod_particle_cherry_petals',
      name: 'Cherry Blossom Petals Aura',
      category: 'particles',
      price: 15000,
      badge: 'PARTICLE',
      image_url: 'https://images.unsplash.com/photo-1522383225653-ed111181a951?w=400&q=80',
      desc: 'Radiate gentle glowing cherry blossom petals and springtime shimmer wherever you walk.',
      features: ['Dynamic Particle Trails', 'Customizable Density', 'Multiplayer In-Game Sync']
    },
    {
      id: 'prod_particle_void_spark',
      name: 'Electric Void Sparks',
      category: 'particles',
      price: 18000,
      badge: 'FX AURA',
      image_url: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=400&q=80',
      desc: 'High-voltage ultraviolet electric arcs crackling around your player feet and armor.',
      features: ['Lightning Spark FX', 'Sound Toggle Option', 'Low Performance Overhead']
    },
    {
      id: 'prod_name_cherry_bloom',
      name: 'Cherry Blossom Pink Nametag',
      category: 'names',
      price: 12000,
      badge: 'COLOR EFFECT',
      image_url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400&q=80',
      desc: 'Soft gradient pastel pink and glowing white nametag with sakura petal emblem in chat.',
      features: ['Exclusive Pink Shimmer', 'Tablist & Overhead Sync', 'Custom Prefix Badge']
    },
    {
      id: 'prod_bundle_cherry_collection',
      name: 'Cherry Blossom Master Bundle',
      category: 'bundles',
      price: 45000,
      badge: 'BEST VALUE',
      image_url: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=400&q=80',
      desc: 'Complete Cherry Grove set: includes Cherry Blossom Cape, Fox Pet, Petal Aura, and Pink Nametag with 30% savings!',
      features: ['Includes 4 Complete Items', 'Exclusive Cherry Grove Title', 'Instant Atomic Unlock']
    }
  ];

  for (const item of itemsToAdd) {
    const existing = db.queryOne('SELECT * FROM products WHERE id = ?', [item.id]);
    if (!existing) {
      db.run(
        'INSERT INTO products (id, name, slug, description, price_coins, category, badge, image_url, is_featured, is_active, features_json, tags_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          item.id,
          item.name,
          item.id,
          item.desc,
          item.price,
          item.category,
          item.badge,
          item.image_url,
          1,
          1,
          JSON.stringify(item.features),
          JSON.stringify([item.category, 'store']),
          new Date().toISOString()
        ]
      );
      console.log('Inserted ' + item.id);
    }
  }

  db.persist();
  console.log('Database updated and persisted successfully.');
}

seed().catch(console.error);
