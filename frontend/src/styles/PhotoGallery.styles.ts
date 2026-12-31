import styled from "styled-components";

export const GalleryContainer = styled.div`
  padding: ${({ theme }) => theme.spacing.lg};
  margin: 35px auto 0;
  max-width: 1000px;
  width: 100%;
  box-sizing: border-box; /* Important: include padding in width calculation */
  
  /* Remove focus outline but maintain accessibility */
  &:focus {
    outline: none;
  }
  
  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    padding: ${({ theme }) => theme.spacing.md};
    margin: 20px auto 0;
    max-width: 100%; /* Ensure container doesn't exceed screen width */
  }
  
  @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
    padding: ${({ theme }) => theme.spacing.sm};
    margin: 10px auto 0;
  }
  
  /* Ensure the gallery respects container boundaries */
  .image-gallery {
    background-color: ${({ theme }) => theme.colors.background.secondary};
    border-radius: ${({ theme }) => theme.borderRadius.lg};
    overflow: hidden;
    box-shadow: 0 8px 20px ${({ theme }) => theme.colors.ui.shadow};
    width: 100%; /* Force gallery to respect container width */
    max-width: 786px; /* Set maximum width to 786px to prevent whitespace on portrait images */
    margin: 0 auto; /* Center the gallery */
  }
  
  .image-gallery-content {
    position: relative;
    max-width: 100%; /* Never exceed the container */
  }

  /* v2 lays all slides out in a flex row, so the track must be bounded by the
     fixed-height wrapper or the tallest cloned slide sets the row height. */
  .image-gallery-slide-wrapper > .image-gallery-swipe,
  .image-gallery-slide-wrapper > .image-gallery-swipe .image-gallery-slides,
  .image-gallery-slide-wrapper > .image-gallery-swipe .image-gallery-slides-container {
    height: 100%;
  }
  
  .image-gallery-slide-wrapper {
    /* Changed fixed height to responsive values */
    height: 442px; /* Match landscape image height exactly */
    max-height: 442px; /* Set equal to height to prevent stretching */
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: ${({ theme }) => theme.colors.background.tertiary};
    width: 100%; /* Ensure full width */
    overflow: hidden; /* Prevent overflow */
    
    @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
      height: 45vh;
      max-height: 450px;
    }
    
    @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
      height: 40vh;
      max-height: 350px;
    }
  }
  
  /* Add a style for the react-window list container */
  .react-window-list {
    background-color: ${({ theme }) => theme.colors.background.secondary};
    border-top: 1px solid ${({ theme }) => theme.colors.ui.border};
    margin-top: ${({ theme }) => theme.spacing.md};
    padding: ${({ theme }) => theme.spacing.md} 0;
    
    @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
      padding: ${({ theme }) => theme.spacing.sm} 0;
      margin-top: ${({ theme }) => theme.spacing.sm};
    }
    
    @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
      padding: ${({ theme }) => theme.spacing.xs} 0;
      margin-top: ${({ theme }) => theme.spacing.xs};
    }
  }
  
  .image-gallery-slide {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    transition: opacity ${({ theme }) => theme.transitions.medium};
    width: 100%; /* Ensure slide takes full width */
    max-width: 100%; /* Make sure slide doesn't exceed container */
    overflow: hidden; /* Prevent overflow */
  }
  
  .image-gallery-slide .image-gallery-image {
    object-fit: contain;
    max-height: 100%;
    max-width: 100%;
    transition: opacity ${({ theme }) => theme.transitions.medium};
    /* Maintaining aspect ratio is important */
    width: auto;
    height: 100%; /* Force height to 100% to fill container vertically */
    
    @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
      max-width: 100%; /* Make sure image doesn't exceed container on smaller screens */
    }
  }

  .image-gallery-slide video {
    max-height: 100%;
    max-width: 100%;
    object-fit: contain;
    transition: opacity ${({ theme }) => theme.transitions.medium};
    /* Maintaining aspect ratio for videos too */
    width: auto;
    height: auto;
    
    @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
      max-width: 100%; /* Make sure video doesn't exceed container on smaller screens */
    }
  }
  
  .image-gallery-description {
    background-color: ${({ theme }) => theme.colors.ui.overlay};
    padding: 10px 16px;
    border-radius: ${({ theme }) => theme.borderRadius.md};
    font-size: ${({ theme }) => theme.typography.fontSize.sm};
    letter-spacing: 0.3px;
    position: absolute;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    max-width: 80%;
    text-align: center;
    z-index: ${({ theme }) => theme.zIndex.overlay};
    box-shadow: 0 4px 10px rgba(0, 0, 0, 0.2);
    
    @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
      font-size: ${({ theme }) => theme.typography.fontSize.xs};
      padding: 8px 12px;
      bottom: 10px;
      max-width: 90%;
    }
  }
  
  .image-gallery-thumbnails-container {
    display: flex;
    overflow-x: auto;
    padding: ${({ theme }) => theme.spacing.md} 0;
    justify-content: center;
    background-color: ${({ theme }) => theme.colors.background.primary};
    border-top: 1px solid ${({ theme }) => theme.colors.ui.border};
    
    /* Make thumbnails container responsive */
    @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
      padding: ${({ theme }) => theme.spacing.sm} 0;
    }
    
    /* Ensure horizontal scrolling works well on mobile */
    @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
      justify-content: flex-start;  /* Start alignment for better scrolling experience */
      padding: ${({ theme }) => theme.spacing.xs} 0;
    }
  }
  
  .image-gallery-thumbnail {
    width: 80px !important; 
    height: auto !important;
    aspect-ratio: 4/3;
    margin: 0 ${({ theme }) => theme.spacing.xs};
    border-radius: ${({ theme }) => theme.borderRadius.md};
    overflow: hidden;
    transition: all ${({ theme }) => theme.transitions.short};
    box-shadow: 0 2px 6px ${({ theme }) => theme.colors.ui.shadow};
    
    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 8px ${({ theme }) => theme.colors.ui.shadow};
    }
    
    /* Make thumbnails smaller on mobile */
    @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
      width: 70px !important;
    }
    
    @media (max-width: ${({ theme }) => theme.breakpoints.xs}) {
      width: 60px !important;
    }
  }
  
  .image-gallery-thumbnail.active {
    border: 2px solid ${({ theme }) => theme.colors.primary};
    transform: translateY(-2px) scale(1.05);
  }
  
  .image-gallery-thumbnail-image {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  
  .image-gallery-icon {
    filter: drop-shadow(0px 0px 3px rgba(0, 0, 0, 0.3));
    color: ${({ theme }) => theme.colors.text.light};
    
    &:hover {
      color: ${({ theme }) => theme.colors.primary};
    }
    
    /* Make navigation icons more touch-friendly on mobile */
    @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
      padding: 5px;
    }
  }

  /* Match the previous gallery control geometry and icon stroke. */
  .image-gallery-left-nav,
  .image-gallery-right-nav {
    padding: 50px 10px;

    @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
      padding: 5px;
    }
  }

  .image-gallery-left-nav .image-gallery-svg,
  .image-gallery-right-nav .image-gallery-svg {
    width: 60px;
    height: 120px;
    stroke-linecap: round;
    stroke-linejoin: round;

    @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
      width: 36px;
      height: 72px;
    }

    @media (max-width: 480px) {
      width: 24px;
      height: 48px;
    }
  }

  .image-gallery-fullscreen-button .image-gallery-svg {
    width: 28px;
    height: 28px;

    @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
      width: 24px;
      height: 24px;
    }

    @media (max-width: 480px) {
      width: 16px;
      height: 16px;
    }
  }

  .image-gallery-fullscreen-button {
    @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
      padding: 15px;
    }

    @media (max-width: 480px) {
      padding: 10px;
    }

    @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
      padding: 5px;
    }
  }

  .image-loading {
    opacity: 0.5;
  }
`;

export const PositionIndicator = styled.div`
  position: absolute;
  top: ${({ theme }) => theme.spacing.sm};
  right: ${({ theme }) => theme.spacing.sm};
  background-color: ${({ theme }) => theme.colors.ui.overlay};
  color: ${({ theme }) => theme.colors.text.light};
  padding: ${({ theme }) => theme.spacing.xs} ${({ theme }) => theme.spacing.sm};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  z-index: ${({ theme }) => theme.zIndex.overlay};
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.2);
  
  @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
    padding: ${({ theme }) => theme.spacing.xs};
    font-size: calc(${({ theme }) => theme.typography.fontSize.xs} - 1px);
  }
`;

export const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 300px;
  color: ${({ theme }) => theme.colors.text.secondary};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  background-color: ${({ theme }) => theme.colors.background.secondary};
  box-shadow: 0 4px 12px ${({ theme }) => theme.colors.ui.shadow};
  
  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    height: 250px;
  }
  
  @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
    height: 200px;
    padding: ${({ theme }) => theme.spacing.md};
  }
  
  h3 {
    margin-bottom: ${({ theme }) => theme.spacing.sm};
    font-size: ${({ theme }) => theme.typography.fontSize.lg};
    color: ${({ theme }) => theme.colors.text.primary};
    
    @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
      font-size: ${({ theme }) => theme.typography.fontSize.md};
    }
  }
  
  p {
    color: ${({ theme }) => theme.colors.text.secondary};
    
    @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
      font-size: ${({ theme }) => theme.typography.fontSize.sm};
    }
  }
`;

export const MediaContainer = styled.div`
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  position: relative;
  overflow: hidden;
`;

export const VideoElement = styled.video<{ $isPlaying: boolean }>`
  max-height: 100%;
  max-width: 100%;
  object-fit: contain;
  background-color: ${({ $isPlaying, theme }) => 
    $isPlaying ? "transparent" : "rgba(0,0,0,0.02)"};
  cursor: pointer;
  
  /* Ensure videos are responsive */
  width: auto;
  height: auto;
`;

export const PlayPauseIndicator = styled.div`
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background-color: ${({ theme }) => theme.colors.ui.overlay};
  color: ${({ theme }) => theme.colors.text.light};
  width: 60px;
  height: 60px;
  border-radius: ${({ theme }) => theme.borderRadius.xl};
  display: flex;
  align-items: center;
  justify-content: center;
  
  @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
    width: 50px;
    height: 50px;
  }
  
  svg {
    width: 30px;
    height: 30px;
    
    @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
      width: 25px;
      height: 25px;
    }
  }
`;

export const StyledProgressiveImage = styled.img<{ $loaded: boolean }>`
  max-height: 100%;
  max-width: 100%;
  object-fit: contain;
  transition: opacity ${({ theme }) => theme.transitions.medium};
  opacity: ${({ $loaded }) => ($loaded ? "1" : "0.5")};

  /* Keep the intrinsic aspect ratio within the gallery frame */
  width: 100%;
  height: auto;
`;

export const ShareButton = styled.button<{ $isOpen: boolean }>`
  position: fixed;
  bottom: 24px;
  right: 24px;
  width: 48px;
  height: 48px;
  border-radius: ${({ theme }) => theme.borderRadius.xl};
  background-color: ${({ theme }) => theme.colors.ui.overlay};
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  z-index: ${({ theme }) => theme.zIndex.modal};
  transition: all ${({ theme }) => theme.transitions.short};

  &:hover {
    transform: scale(1.1);
    background-color: ${({ theme }) => theme.colors.primary};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: 2px;
  }

  &:active {
    transform: scale(0.95);
  }

  svg {
    width: 24px;
    height: 24px;
    fill: ${({ theme }) => theme.colors.text.light};
  }

  @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
    width: 44px;
    height: 44px;
    bottom: 20px;
    right: 20px;

    svg {
      width: 22px;
      height: 22px;
    }
  }
`;

export const ShareMenu = styled.div<{ $isOpen: boolean }>`
  position: fixed;
  bottom: 84px;
  right: 24px;
  background-color: ${({ theme }) => theme.colors.background.secondary};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
  z-index: ${({ theme }) => theme.zIndex.modal};
  overflow: hidden;
  opacity: ${({ $isOpen }) => ($isOpen ? "1" : "0")};
  transform: ${({ $isOpen }) => ($isOpen ? "translateY(0)" : "translateY(10px)")};
  visibility: ${({ $isOpen }) => ($isOpen ? "visible" : "hidden")};
  transition: all ${({ theme }) => theme.transitions.short}, visibility 0s ${({ $isOpen }) => ($isOpen ? "0s" : "0.2s")};

  @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
    bottom: 76px;
    right: 20px;
  }
`;

export const ShareMenuItem = styled.button`
  width: 100%;
  padding: 14px 20px;
  border: none;
  background-color: transparent;
  color: ${({ theme }) => theme.colors.text.primary};
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 12px;
  transition: background-color ${({ theme }) => theme.transitions.short};

  &:hover {
    background-color: ${({ theme }) => theme.colors.ui.hover};
  }

  &:focus-visible {
    background-color: ${({ theme }) => theme.colors.ui.hover};
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: -2px;
  }

  &:active {
    background-color: ${({ theme }) => theme.colors.ui.active};
  }

  svg {
    width: 20px;
    height: 20px;
    fill: currentColor;
  }

  @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
    padding: 12px 18px;
    font-size: ${({ theme }) => theme.typography.fontSize.xs};

    svg {
      width: 18px;
      height: 18px;
    }
  }
`;

export const ShareOverlay = styled.div<{ $isOpen: boolean }>`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: transparent;
  z-index: ${({ theme }) => theme.zIndex.modal - 1};
  display: ${({ $isOpen }) => ($isOpen ? "block" : "none")};
`;

export const CopyToast = styled.div<{ $visible: boolean }>`
  position: fixed;
  bottom: 100px;
  left: 50%;
  transform: translateX(-50%) ${({ $visible }) => ($visible ? "translateY(0)" : "translateY(20px)")};
  background-color: ${({ theme }) => theme.colors.background.secondary};
  color: ${({ theme }) => theme.colors.text.primary};
  padding: 12px 24px;
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  opacity: ${({ $visible }) => ($visible ? "1" : "0")};
  visibility: ${({ $visible }) => ($visible ? "visible" : "hidden")};
  transition: all ${({ theme }) => theme.transitions.short};
  z-index: ${({ theme }) => theme.zIndex.modal + 1};

  @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
    bottom: 80px;
    padding: 10px 20px;
    font-size: ${({ theme }) => theme.typography.fontSize.xs};
  }
`; 