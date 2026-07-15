export const getImageUrl = (imagePath, categoryName) => {
  if (!imagePath || imagePath.includes('dummy-') || imagePath.includes('placeholder') || imagePath.trim() === '') {
    const cat = categoryName ? categoryName.toLowerCase() : '';
    if (cat.includes('prog') || cat.includes('code') || cat.includes('tech')) {
      return 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800';
    }
    if (cat.includes('design') || cat.includes('ui') || cat.includes('ux')) {
      return 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=800';
    }
    if (cat.includes('tut') || cat.includes('learn') || cat.includes('guide')) {
      return 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800';
    }
    if (cat.includes('style') || cat.includes('life')) {
      return 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=800';
    }
    return 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=800';
  }
  return imagePath.startsWith('http') ? imagePath : `http://localhost:5000${imagePath}`;
};

export const handleImageError = (e) => {
  e.target.onerror = null; // Prevent loop
  e.target.src = 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=800';
};
