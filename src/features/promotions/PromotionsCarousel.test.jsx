import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getFallbackData } from '../../data/fallback.js';
import PromotionsCarousel from './PromotionsCarousel.jsx';

function renderPromotions() {
  const { catalog, settings } = getFallbackData();
  return render(<PromotionsCarousel catalog={catalog} settings={settings} onSelect={vi.fn()} reducedMotion />);
}

describe('PromotionsCarousel', () => {
  afterEach(cleanup);

  it('muestra únicamente la promoción 2x1 en estuches', () => {
    renderPromotions();

    expect(screen.getByText('Promoci\u00f3n 2x1 en Estuches')).toBeInTheDocument();
    expect(screen.queryByText('AirPods 4 + tu estuche')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ir a Promoci\u00f3n 2x1 en Estuches' })).toHaveAttribute('aria-current', 'true');
  });

  it('abre el configurador del combo y expone la acci\u00f3n de WhatsApp', () => {
    renderPromotions();
    fireEvent.click(screen.getByRole('button', { name: 'Consultar Disponibilidad' }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Personaliz\u00e1 tu combo' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Seleccionar color del estuche de iPhone' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Seleccionar color del estuche de AirPods' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Solicitar combo de estuches/ })).toHaveAttribute('href', expect.stringContaining('wa.me'));
  });
});
