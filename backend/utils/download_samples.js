const fs = require('fs');
const path = require('path');
const axios = require('axios');

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');

const samples = {
  'sample-umbrella.jpg': 'https://images.unsplash.com/photo-1527788263495-31a1ee02d089?auto=format&fit=crop&w=400&q=80',
  'sample-raincoat.jpg': 'https://images.unsplash.com/photo-1548883354-7622d03aca27?auto=format&fit=crop&w=400&q=80',
  'sample-shoes.jpg': 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=400&q=80',
  'sample-sunscreen.jpg': 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=400&q=80',
  'sample-sunglasses.jpg': 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=400&q=80',
  'sample-hat.jpg': 'https://images.unsplash.com/photo-1533055640609-24b498dfd74c?auto=format&fit=crop&w=400&q=80',
  'sample-jacket.jpg': 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=400&q=80',
  'sample-scarf.jpg': 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=400&q=80',
  'sample-backpack.jpg': 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=400&q=80',
  'sample-bottle.jpg': 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=400&q=80'
};

async function downloadImages() {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  console.log('🚀 Downloading product sample images...');

  for (const [filename, url] of Object.entries(samples)) {
    const filePath = path.join(UPLOADS_DIR, filename);
    
    // Check if file already exists
    if (fs.existsSync(filePath)) {
      console.log(`- ${filename} already exists, skipping.`);
      continue;
    }

    try {
      console.log(`- Downloading ${filename}...`);
      const response = await axios({
        url,
        method: 'GET',
        responseType: 'stream'
      });

      const writer = fs.createWriteStream(filePath);
      response.data.pipe(writer);

      await new Promise((resolve, reject) => {
        writer.on('finish', resolve);
        writer.on('error', reject);
      });
      
      console.log(`  ✓ Saved ${filename}`);
    } catch (err) {
      console.error(`  ✗ Error downloading ${filename}:`, err.message);
      
      // Fallback: Write 1x1 white pixel JPEG to avoid 404 errors
      const fallbackHex = 'ffd8ffe000104a46496600010101006000600000ffdb004300080606070605080707070909080a0c140d0c0b0b0c1912130f141d1a1f1e1d1a1c1c20242e2720222c231c1c2837292c30313434341f27393d38323c2e333432ffc0000b080001000101011100ffc4001f0000010501010101010100000000000000000102030405060708090a0bffc400b5100002010303020403050504040000017d01020300041105122131410613516107227114328191a1082342b1c11552d1f02433627282090a161718191a25262728292a3435363738393a434445464748494a535455565758595a636465666768696a737475767778797a838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9faffda000c03010002110311003f0000f9fe8a28a00fffd9';
      fs.writeFileSync(filePath, Buffer.from(fallbackHex, 'hex'));
      console.log(`  ✓ Saved 1x1 fallback pixel for ${filename}`);
    }
  }

  console.log('🎉 Finished seeding sample images.');
}

downloadImages();
