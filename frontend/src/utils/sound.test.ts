import { afterEach, describe, expect, it } from 'vitest';
import { setSoundEnabled, soundEnabled, soundFor } from './sound';

afterEach(() => localStorage.clear());

function element(html: string): Element {
  const host = document.createElement('div');
  host.innerHTML = html;
  return host.firstElementChild!;
}

describe('button sounds', () => {
  it('are on until turned off, and the choice is remembered', () => {
    expect(soundEnabled()).toBe(true);
    setSoundEnabled(false);
    expect(localStorage.getItem('sound')).toBe('off');
    expect(soundEnabled()).toBe(false);
    setSoundEnabled(true);
    expect(soundEnabled()).toBe(true);
  });

  it('pick a sound for each kind of control', () => {
    expect(soundFor(element('<button type="button">Book</button>'))).toBe('tap');
    expect(soundFor(element('<button type="submit">Save</button>'))).toBe('confirm');
    expect(soundFor(element('<button class="btn-danger">Delete</button>'))).toBe('danger');
    expect(soundFor(element('<a href="/bookings">My bookings</a>'))).toBe('tap');
  });

  it('stay quiet for disabled buttons and plain text', () => {
    expect(soundFor(element('<button disabled>Sold out</button>'))).toBeNull();
    expect(soundFor(element('<p>Just text</p>'))).toBeNull();
    expect(soundFor(null)).toBeNull();
  });

  it('use the button around an icon or label that was clicked', () => {
    const button = element('<button type="submit"><span>Book</span></button>');
    expect(soundFor(button.querySelector('span'))).toBe('confirm');
  });
});
