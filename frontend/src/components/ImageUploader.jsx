import React, { useState, useRef } from 'react';
import API from '../api/axios';

const ImageUploader = ({ value, onUploadSuccess, onUploadError }) => {
  const [loading, setLoading] = useState(false);
  const [localPreview, setLocalPreview] = useState(null);
  const fileInputRef = useRef(null);

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Check size limit (e.g. 5MB)
    if (file.size > 5 * 1024 * 1024) {
      if (onUploadError) onUploadError('Image size should be less than 5MB');
      return;
    }

    // Set local preview
    const previewUrl = URL.createObjectURL(file);
    setLocalPreview(previewUrl);
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('image', file);

      const { data } = await API.post('/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      // Call success handler passing returned server URL (e.g. /uploads/image.jpg)
      // Resolve base server URL dynamically on render
      onUploadSuccess(data.image);
    } catch (err) {
      console.error('Image upload failed:', err);
      if (onUploadError) {
        onUploadError(err.response?.data?.message || 'Failed to upload image');
      }
      setLocalPreview(null);
    } finally {
      setLoading(false);
    }
  };

  const removeImage = (e) => {
    e.stopPropagation();
    setLocalPreview(null);
    onUploadSuccess('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Resolve absolute image URL if value represents relative path
  const imageSource = localPreview || (value ? (value.startsWith('http') ? value : `http://localhost:5000${value}`) : null);

  return (
    <div>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/*"
        style={{ display: 'none' }}
      />
      
      {imageSource ? (
        <div className="upload-preview-container">
          <img src={imageSource} alt="Preview" className="upload-preview-img" />
          <button type="button" onClick={removeImage} className="upload-preview-remove">
            ×
          </button>
          {loading && (
            <div
              className="flex-center"
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                background: 'rgba(0,0,0,0.5)',
              }}
            >
              <div className="spinner" style={{ width: '30px', height: '30px', margin: 0 }}></div>
            </div>
          )}
        </div>
      ) : (
        <div className="upload-wrapper" onClick={() => fileInputRef.current?.click()}>
          <div className="upload-icon">📁</div>
          <p style={{ fontWeight: 600, marginBottom: '0.25rem' }}>Upload Cover Image</p>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Support PNG, JPG, JPEG, or WEBP (Max 5MB)
          </p>
        </div>
      )}
    </div>
  );
};

export default ImageUploader;
export { ImageUploader };
