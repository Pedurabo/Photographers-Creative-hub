const fs = require('fs-extra');
const path = require('path');

// Create sample images using canvas
const { createCanvas } = require('canvas');

function createSampleImage(filename, width = 800, height = 600, text = 'Sample Image') {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  
  // Background gradient
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, '#1a1a2e');
  gradient.addColorStop(1, '#16213e');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  
  // Border
  ctx.strokeStyle = '#4a90e2';
  ctx.lineWidth = 5;
  ctx.strokeRect(20, 20, width - 40, height - 40);
  
  // Icon
  ctx.fillStyle = '#4a90e2';
  ctx.font = '64px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('📷', width / 2, height / 2 - 50);
  
  // Text
  ctx.fillStyle = '#ffffff';
  ctx.font = '24px Arial';
  ctx.fillText(text, width / 2, height / 2 + 20);
  
  // Filename
  ctx.fillStyle = '#4a90e2';
  ctx.font = '16px Arial';
  ctx.fillText(filename, width / 2, height / 2 + 60);
  
  return canvas.toBuffer('image/jpeg');
}

async function createSampleImages() {
  const uploadsDir = path.join(__dirname, 'uploads');
  await fs.ensureDir(uploadsDir);
  
  const sampleImages = [
    { filename: 'sample-wedding-1.jpg', text: 'Wedding Ceremony' },
    { filename: 'sample-wedding-2.jpg', text: 'Wedding Reception' },
    { filename: 'sample-portrait-1.jpg', text: 'Professional Portrait' }
  ];
  
  for (const image of sampleImages) {
    const imageBuffer = createSampleImage(image.filename, 800, 600, image.text);
    const filePath = path.join(uploadsDir, image.filename);
    await fs.writeFile(filePath, imageBuffer);
    console.log(`Created: ${image.filename}`);
  }
  
  console.log('Sample images created successfully!');
}

createSampleImages().catch(console.error);
