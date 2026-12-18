import { act, renderHook, cleanup } from '@testing-library/react';
import { useVoiceRecognition } from './useVoiceRecognition';
import { toast } from '@/hooks/use-toast';

vi.mock('@/hooks/use-toast', () => ({ toast: vi.fn() }));

class Recognition {
  static instances: Recognition[] = [];
  onstart: any;
  onend: any;
  onresult: any;
  onerror: any;
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start = vi.fn(() => this.onstart?.());
  stop = vi.fn();
  abort = vi.fn();
  constructor() { Recognition.instances.push(this); }
  result(parts: [string, boolean][]) {
    this.onresult?.({ results: parts.map(([transcript, isFinal]) => Object.assign([{ transcript }], { isFinal })) });
  }
}

beforeEach(() => {
  Recognition.instances = [];
  vi.clearAllMocks();
  (window as any).SpeechRecognition = Recognition;
  delete (window as any).webkitSpeechRecognition;
});
afterEach(cleanup);

it('keeps one recorder when the callback changes and uses the latest callback', () => {
  const first = vi.fn();
  const latest = vi.fn();
  const { result, rerender } = renderHook(({ callback }) => useVoiceRecognition({ onTranscript: callback }), { initialProps: { callback: first } });
  act(() => result.current.toggle());
  rerender({ callback: latest });
  act(() => Recognition.instances[0].result([['Hello', true]]));
  expect(Recognition.instances).toHaveLength(1);
  expect(first).not.toHaveBeenCalled();
  expect(latest).toHaveBeenCalledWith('Hello');
});

it('shows interim speech without sending it and delivers each final segment once', () => {
  const callback = vi.fn();
  const { result } = renderHook(() => useVoiceRecognition({ onTranscript: callback }));
  act(() => result.current.toggle());
  const recorder = Recognition.instances[0];
  act(() => recorder.result([['weather', false]]));
  expect(result.current.interimTranscript).toBe('weather');
  expect(callback).not.toHaveBeenCalled();
  act(() => recorder.result([['weather', true]]));
  act(() => recorder.result([['weather', true], ['in Delhi', true]]));
  expect(callback.mock.calls).toEqual([['weather'], ['in Delhi']]);
});

it('stops rather than starting twice and accepts final speech while stopping', () => {
  const callback = vi.fn();
  const { result } = renderHook(() => useVoiceRecognition({ onTranscript: callback }));
  act(() => { result.current.toggle(); result.current.toggle(); });
  const recorder = Recognition.instances[0];
  expect(recorder.start).toHaveBeenCalledTimes(1);
  expect(recorder.stop).toHaveBeenCalledTimes(1);
  act(() => recorder.result([['Hello', true]]));
  expect(callback).toHaveBeenCalledWith('Hello');
  act(() => recorder.onend());
  expect(result.current.isListening).toBe(false);
  act(() => result.current.toggle());
  act(() => recorder.result([['Hello again', true]]));
  expect(callback).toHaveBeenLastCalledWith('Hello again');
});

it('cancels on send or disable and ignores late speech', () => {
  const callback = vi.fn();
  const { result, rerender, unmount } = renderHook(({ disabled }) => useVoiceRecognition({ onTranscript: callback, disabled }), { initialProps: { disabled: false } });
  act(() => result.current.toggle());
  act(() => result.current.cancel());
  act(() => Recognition.instances[0].result([['late', true]]));
  expect(callback).not.toHaveBeenCalled();
  act(() => result.current.toggle());
  rerender({ disabled: true });
  expect(result.current.isListening).toBe(false);
  expect(Recognition.instances[0].abort).toHaveBeenCalledTimes(2);
  unmount();
  expect(Recognition.instances[0].onresult).toBeNull();
});

it('explains permission denial and recovers from start failures', () => {
  const { result } = renderHook(() => useVoiceRecognition({ onTranscript: vi.fn() }));
  const recorder = Recognition.instances[0];
  recorder.start.mockImplementationOnce(() => { throw new DOMException('Denied', 'NotAllowedError'); });
  act(() => result.current.toggle());
  expect(result.current.isListening).toBe(false);
  expect(toast).toHaveBeenCalledWith(expect.objectContaining({ description: expect.stringContaining('Allow microphone access') }));
  act(() => result.current.toggle());
  expect(result.current.isListening).toBe(true);
  act(() => recorder.onerror({ error: 'network' }));
  expect(result.current.isListening).toBe(false);
  expect(toast).toHaveBeenLastCalledWith(expect.objectContaining({ description: expect.stringContaining('internet connection') }));
});

it('supports the prefixed browser API and Hindi', () => {
  delete (window as any).SpeechRecognition;
  (window as any).webkitSpeechRecognition = Recognition;
  const { result } = renderHook(() => useVoiceRecognition({ onTranscript: vi.fn(), language: 'hi-IN' }));
  act(() => result.current.toggle());
  expect(Recognition.instances[0].lang).toBe('hi-IN');
  expect(result.current.isListening).toBe(true);
});

it('offers typing when speech recognition is unsupported', () => {
  delete (window as any).SpeechRecognition;
  const { result } = renderHook(() => useVoiceRecognition({ onTranscript: vi.fn() }));
  act(() => result.current.toggle());
  expect(toast).toHaveBeenCalledWith(expect.objectContaining({ description: expect.stringContaining('type your message') }));
  expect(result.current.isListening).toBe(false);
});