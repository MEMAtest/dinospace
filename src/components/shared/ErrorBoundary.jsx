import { Component } from 'react';

const reload = () => window.location.reload();

// Without this, one broken picture or a chunk missing after an update would
// leave a child on a blank screen. Saved progress is untouched either way.
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    console.error('Screen stopped', error, info?.componentStack);
  }

  componentDidUpdate(previous) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const { onHome } = this.props;
    return (
      <main role="alert" className="grid min-h-[80dvh] w-full place-items-center bg-gradient-to-b from-sky-200 to-amber-100 p-6 text-center">
        <section className="w-full max-w-md rounded-[2.4rem] border-4 border-white bg-white/90 p-8 shadow-2xl">
          <p className="text-7xl" aria-hidden="true">🦕</p>
          <h1 className="mt-3 text-3xl font-black text-slate-800">Oops! Let’s try that again.</h1>
          <div className="mt-6 flex items-end justify-center gap-8">
            <button type="button" onClick={reload} className="grid justify-items-center gap-2 font-black text-slate-700">
              <span aria-hidden="true" className="grid h-24 w-24 place-items-center rounded-full border-4 border-white bg-gradient-to-b from-lime-400 to-green-600 text-5xl text-white shadow-[0_6px_0_#166534]">↻</span>
              Try again
            </button>
            {onHome && <button type="button" onClick={onHome} className="grid justify-items-center gap-2 font-black text-slate-700">
              <span aria-hidden="true" className="grid h-20 w-20 place-items-center rounded-full border-4 border-white bg-gradient-to-b from-amber-300 to-orange-500 text-4xl shadow-[0_6px_0_#9a3412]">🏠</span>
              Home
            </button>}
          </div>
        </section>
      </main>
    );
  }
}
