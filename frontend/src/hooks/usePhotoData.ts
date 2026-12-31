import { useState, useEffect, useRef, useCallback } from "react";
import { Photo, TimelinePeriod } from "../types";
import PhotoService from "../services/PhotoService";

// Simplified hook with error states
const usePhotoData = () => {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [timeline, setTimeline] = useState<TimelinePeriod[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Service ref to avoid recreation
  const photoServiceRef = useRef<PhotoService | null>(null);

  // Loading state
  const isLoadingData = useRef(false);

  // Create the load data function with useCallback to prevent recreation
  const loadData = useCallback(async () => {
    // Prevent multiple concurrent loads
    if (isLoadingData.current) {
      return;
    }

    isLoadingData.current = true;
    setLoading(true);
    setError(null);

    try {
      // Ensure we have a PhotoService instance
      if (!photoServiceRef.current) {
        photoServiceRef.current = new PhotoService();
      }

      const photoService = photoServiceRef.current;

      // Load photos and timeline data
      const photoData = await photoService.listPhotos();
      const timelineData = await photoService.getTimeline();

      setPhotos(photoData);
      setTimeline(timelineData);
    } catch (err) {
      console.error("Error loading photo data:", err);
      setError("Failed to load photos. Please check your connection and try again.");
    } finally {
      setLoading(false);
      isLoadingData.current = false;
    }
  }, []);

  // Function to force refresh by clearing cache and reloading
  const refreshData = useCallback(async () => {
    photoServiceRef.current?.clearCache();
    photoServiceRef.current = new PhotoService();
    await loadData();
  }, [loadData]);

  useEffect(() => {
    loadData();

    // Cleanup function
    return () => {
      // Cancel any pending operations if component unmounts
      photoServiceRef.current = null;
    };
  }, [loadData]);

  return {
    photos,
    timeline,
    loading,
    error,
    refreshData
  };
};

export default usePhotoData;
