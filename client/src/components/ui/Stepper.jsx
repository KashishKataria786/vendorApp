import { Minus, Plus } from 'lucide-react';
import { motion } from 'framer-motion';

export function Stepper({ value, onDecrement, onIncrement, max = 20, label = 'Quantity' }) {
  return (
    <div
      className="inline-flex items-center rounded-pill border-2 border-ink bg-paper overflow-hidden min-h-[48px]"
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        onClick={onDecrement}
        aria-label="Decrease quantity"
        className="w-11 h-11 inline-flex items-center justify-center hover:bg-shutter-soft active:bg-shutter-soft cursor-pointer"
      >
        <Minus className="w-4 h-4" />
      </button>
      <motion.span
        key={value}
        initial={{ scale: 1.2 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.15 }}
        className="w-7 text-center font-bold tabular-nums text-base"
      >
        {value}
      </motion.span>
      <button
        type="button"
        onClick={onIncrement}
        disabled={value >= max}
        aria-label="Increase quantity"
        className="w-11 h-11 inline-flex items-center justify-center hover:bg-shutter-soft active:bg-shutter-soft disabled:opacity-40 cursor-pointer"
      >
        <Plus className="w-4 h-4" />
      </button>
    </div>
  );
}
