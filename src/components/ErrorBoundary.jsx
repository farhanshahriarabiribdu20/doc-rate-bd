import React from 'react';

/** Stops one broken component from blanking the whole site: shows a short message and a reload button instead. */
export default class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(err) { console.error('render error:', err); }
  render() {
    if (!this.state.failed) return this.props.children;
    if (this.props.onClose) {
      return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-4">
          <div className="max-w-sm w-full rounded-3xl bg-white p-6 text-center space-y-3">
            <p className="font-black text-slate-900">এই অংশটি খুলতে সমস্যা হয়েছে</p>
            <p className="text-sm text-slate-600">পেজ রিলোড করে আবার চেষ্টা করুন।</p>
            <div className="flex gap-2 justify-center">
              <button onClick={() => window.location.reload()} className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-black text-sm cursor-pointer">রিলোড করুন</button>
              <button onClick={() => { this.setState({ failed: false }); this.props.onClose(); }} className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-black text-sm cursor-pointer">বন্ধ করুন</button>
            </div>
          </div>
        </div>
      );
    }
    return (
      <div className="min-h-dvh flex items-center justify-center p-6 bg-slate-50">
        <div className="max-w-sm w-full rounded-3xl bg-white border border-slate-200 p-6 text-center space-y-3 shadow">
          <p className="text-3xl">🐔</p>
          <p className="font-black text-slate-900">দুঃখিত, পেজটি দেখাতে সমস্যা হয়েছে</p>
          <p className="text-sm text-slate-600">একটু পরে রিলোড করে দেখুন। সমস্যা থাকলে হটলাইনে জানান।</p>
          <button onClick={() => window.location.reload()} className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-black text-sm cursor-pointer">রিলোড করুন</button>
        </div>
      </div>
    );
  }
}
