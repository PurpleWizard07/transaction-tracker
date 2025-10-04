import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full text-center">
        <h1 className="text-4xl font-bold text-gray-800 mb-4">
          Transaction Tracker
        </h1>
        <p className="text-gray-600 mb-8">
          Manage and view your transactions securely
        </p>
        <Link
          href="/login"
          className="bg-indigo-600 text-white px-8 py-3 rounded-lg hover:bg-indigo-700 transition-colors inline-block font-semibold"
        >
          Login to Continue
        </Link>
      </div>
    </div>
  );
}