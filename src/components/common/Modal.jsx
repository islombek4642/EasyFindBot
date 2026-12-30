/**
 * EasyFindBot — Atomic Bottom Sheet / Modal Component (Portaled to document.body with Swipe-Down Gesture)
 */

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@iconify/react';

let activeModalCount = 0;

export function Modal({
  isOpen,
  onClose,
  title,
  children,
  footer = null,
  showHandle = true,
  className = '',
  variant = 'bottom',
}) {
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startYRef = useRef(0);
  const currentYRef = useRef(0);
  const bodyRef = useRef(null);

  useEffect(() => {
    let rafId1 = null;
    let rafId2 = null;
    let closeTimer = null;

    if (isOpen) {
      setShouldRender(true);
      setDragY(0);
      setIsDragging(false);
      rafId1 = requestAnimationFrame(() => {
        rafId2 = requestAnimationFrame(() => {
          setIsVisible(true);
        });
      });
    } else {
      setIsVisible(false);
      closeTimer = setTimeout(() => {
        setShouldRender(false);
        setDragY(0);
      }, 340);
    }

    return () => {
      if (rafId1) cancelAnimationFrame(rafId1);
      if (rafId2) cancelAnimationFrame(rafId2);
      if (closeTimer) clearTimeout(closeTimer);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    activeModalCount += 1;
    if (activeModalCount === 1) {
      const sbWidth = window.innerWidth - document.documentElement.clientWidth;
      if (sbWidth > 0) {
        document.body.style.paddingRight = `${sbWidth}px`;
      }
      document.body.style.overflow = 'hidden';
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    const backBtn = typeof window !== 'undefined' ? window.Telegram?.WebApp?.BackButton : null;
    const handleBack = () => {
      if (onClose) onClose();
    };
    if (backBtn) {
      try {
        backBtn.show();
        backBtn.onClick(handleBack);
      } catch (e) {}
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (backBtn) {
        try {
          backBtn.offClick(handleBack);
        } catch (e) {}
      }
      activeModalCount = Math.max(0, activeModalCount - 1);
      if (activeModalCount === 0) {
        document.body.style.overflow = '';
        document.body.style.paddingRight = '';
        if (backBtn) {
          try {
            backBtn.hide();
          } catch (e) {}
        }
      }
    };
  }, [isOpen, onClose]);

  if (!shouldRender) return null;

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget && onClose) {
      onClose();
    }
  };

  const isCenter = variant === 'center';

  // Swipe-down touch event handlers
  const handleTouchStart = (e) => {
    if (isCenter) return;
    const touch = e.touches[0];
    startYRef.current = touch.clientY;
    currentYRef.current = touch.clientY;
    setIsDragging(true);
  };

  const handleTouchMove = (e) => {
    if (!isDragging || isCenter) return;
    const touch = e.touches[0];
    currentYRef.current = touch.clientY;
    const deltaY = currentYRef.current - startYRef.current;

    // Only allow dragging downward
    if (deltaY > 0) {
      if (e.cancelable) e.preventDefault();
      setDragY(deltaY);
    } else {
      setDragY(0);
    }
  };

  const handleTouchEnd = () => {
    if (!isDragging || isCenter) return;
    setIsDragging(false);
    const deltaY = currentYRef.current - startYRef.current;

    // If dragged downward more than 80px, dismiss modal
    if (deltaY > 80) {
      if (onClose) {
        onClose();
      }
    } else {
      // Spring back up
      setDragY(0);
    }
  };

  const modalNode = (
    <div
      className={`modal-backdrop ${isVisible ? 'open' : ''} ${isCenter ? 'modal-centered' : ''}`}
      onClick={handleBackdropClick}
    >
      <div
        className={`modal-sheet ${isCenter ? 'modal-sheet-center' : ''} ${className}`}
        style={
          !isCenter && dragY > 0
            ? {
                transform: `translateY(${dragY}px)`,
                transition: isDragging ? 'none' : 'transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
              }
            : undefined
        }
      >
        {!isCenter && showHandle && (
          <div
            className="modal-sheet-handle-zone"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <div className="modal-sheet-handle" />
          </div>
        )}

        {(title || onClose) && (
          <div
            className="modal-header"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <h3 className="modal-title">{title}</h3>
            {onClose && (
              <button
                type="button"
                className="modal-close-btn"
                onClick={onClose}
                aria-label="Close"
              >
                <Icon icon="solar:close-circle-bold" width="20" height="20" />
              </button>
            )}
          </div>
        )}

        <div ref={bodyRef} className="modal-body">
          {children}
        </div>

        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalNode, document.body);
  }

  return modalNode;
}
