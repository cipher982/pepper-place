import React, { useCallback, useRef, useState, useEffect } from "react";
import { Grid, type CellComponentProps, type GridImperativeAPI } from "react-window";
import { Blurhash } from "react-blurhash";
import styled from "styled-components";
import { Photo } from "../types";

interface ThumbnailBarProps {
  photos: Photo[];
  currentIndex: number;
  onSelect: (index: number) => void;
  itemSize?: number;
}

// Styled container for the thumbnail bar
const StyledThumbnailBar = styled.div`
  width: 100%;
`;

const ThumbnailWrapper = styled.div`
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: ${({ theme }) => theme.borderRadius.md};
  overflow: hidden;
`;

const BlurhashOverlay = styled.div<{ $loaded: boolean }>`
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 1;
  opacity: ${({ $loaded }) => ($loaded ? 0 : 1)};
  transition: opacity 0.3s ease-in-out;
  pointer-events: none;
`;

// Styled thumbnail item
const StyledThumbnail = styled.img<{ $isActive: boolean }>`
  width: 100%;
  height: 100%;
  object-fit: cover;
  cursor: pointer;
  transition: all ${({ theme }) => theme.transitions.short};
  box-shadow: 0 2px 6px ${({ theme }) => theme.colors.ui.shadow};
  border: ${({ $isActive, theme }) => 
    $isActive ? `2px solid ${theme.colors.primary}` : "2px solid transparent"};
  transform: ${({ $isActive }) => 
    $isActive ? "translateY(-2px) scale(1.05)" : "none"};
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 8px ${({ theme }) => theme.colors.ui.shadow};
  }
`;

interface ThumbnailItemProps {
  photos: Photo[];
  currentIndex: number;
  onSelect: (index: number) => void;
}

// ThumbnailItem is a single cell in our virtualized list
const ThumbnailItem = ({
  columnIndex,
  style,
  photos,
  currentIndex,
  onSelect,
}: CellComponentProps<ThumbnailItemProps>) => {
  const index = columnIndex;
  const photo = photos[index];
  const [loaded, setLoaded] = useState(false);
  
  const handleClick = useCallback(() => {
    onSelect(index);
  }, [index, onSelect]);
  
  const isActive = index === currentIndex;
  
  return (
    <div style={{ 
      ...style, 
      top: 0,
      padding: 4, 
      boxSizing: "border-box",
      height: "100%",
      display: "flex",
      alignItems: "center"
    }}>
      <ThumbnailWrapper>
        {photo.blurHash && (
          <BlurhashOverlay $loaded={loaded}>
            <Blurhash
              hash={photo.blurHash}
              width="100%"
              height="100%"
              resolutionX={32}
              resolutionY={32}
              punch={1}
            />
          </BlurhashOverlay>
        )}
        <StyledThumbnail
          src={photo.thumbnailUrl}
          alt={`Thumbnail ${index + 1}`}
          onClick={handleClick}
          $isActive={isActive}
          onLoad={() => setLoaded(true)}
          loading="lazy"
          decoding="async"
        />
      </ThumbnailWrapper>
    </div>
  );
};

const ThumbnailBar: React.FC<ThumbnailBarProps> = ({
  photos,
  currentIndex,
  onSelect,
  itemSize = 80,
}) => {
  // When current index changes, scroll to it
  const listRef = useRef<GridImperativeAPI>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(800); // Default fallback width
  
  // Update width when component mounts or window resizes
  useEffect(() => {
    const updateWidth = () => {
      if (containerRef.current) {
        setContainerWidth(containerRef.current.getBoundingClientRect().width);
      }
    };
    
    // Initial calculation
    updateWidth();
    
    // Listen for window resize events
    window.addEventListener("resize", updateWidth);
    
    // Cleanup
    return () => {
      window.removeEventListener("resize", updateWidth);
    };
  }, []);
  
  React.useEffect(() => {
    if (listRef.current && currentIndex >= 0 && currentIndex < photos.length) {
      listRef.current.scrollToColumn({ index: currentIndex, align: "center" });
    }
  }, [currentIndex, photos.length]);
  
  return (
    <StyledThumbnailBar ref={containerRef}>
      {containerWidth > 0 && (
        <Grid
          gridRef={listRef}
          className="react-window-list"
          cellComponent={ThumbnailItem}
          cellProps={{ photos, currentIndex, onSelect }}
          columnCount={photos.length}
          columnWidth={itemSize}
          rowCount={1}
          rowHeight={itemSize + 16}
          defaultHeight={itemSize + 16}
          defaultWidth={containerWidth}
          style={{ height: itemSize + 16, width: containerWidth }}
        />
      )}
    </StyledThumbnailBar>
  );
};

export default ThumbnailBar; 