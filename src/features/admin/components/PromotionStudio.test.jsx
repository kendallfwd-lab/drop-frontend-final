import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { adminRequest } from '../api/adminApi.js';
import PromotionStudio from './PromotionStudio.jsx';

vi.mock('../api/adminApi.js', () => ({ adminRequest: vi.fn() }));

describe('PromotionStudio image upload', () => {
  beforeEach(() => {
    adminRequest.mockResolvedValue({ id: 42 });
    vi.stubGlobal('Image', class {
      naturalWidth = 800;
      naturalHeight = 600;
      set src(_value) { queueMicrotask(() => this.onload?.()); }
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage: vi.fn() });
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/webp;base64,COMPRESSED');
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('saves the selected image in the promotion gallery instead of a temporary blob URL', async () => {
    const { container } = render(<PromotionStudio products={[{ id: 'product-1', name: 'AirPods 3', image: '/images/airpods.webp' }]} />);
    fireEvent.click(screen.getByRole('button', { name: /AirPods 3/ }));
    fireEvent.change(screen.getByLabelText('Precio autorizado CRC'), { target: { value: '7777' } });
    fireEvent.change(container.querySelector('input[type="file"]'), {
      target: { files: [new File(['image'], 'promo.png', { type: 'image/png' })] },
    });

    await waitFor(() => expect(container.querySelector('.dz-promotion-media__image')).toHaveAttribute('src', 'data:image/webp;base64,COMPRESSED'));
    fireEvent.click(screen.getByRole('button', { name: /Guardar borrador/ }));

    await waitFor(() => expect(adminRequest).toHaveBeenCalledWith('/promotions', expect.objectContaining({ method: 'POST' })));
    const request = adminRequest.mock.calls[0][1];
    const payload = JSON.parse(request.body);
    expect(payload.imageGallery[0]).toBe('data:image/webp;base64,COMPRESSED');
    expect(payload.imageGallery[0]).not.toMatch(/^blob:/);
  });
});
