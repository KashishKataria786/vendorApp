import { Minus, Plus } from 'lucide-react';
import { motion } from 'framer-motion';

export function Stepper({ value, onDecrement, onIncrement, max = 20, label = 'Quantity' }) {
  return (
    <div
      className="inline-flex items-center rounded-md border border-brand bg-brand-soft text-brand-strong overflow-hidden min-h-[38px]"
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        onClick={onDecrement}
        aria-label="Decrease quantity"
        className="w-9 h-9 inline-flex items-center justify-center hover:bg-brand/15 active:bg-brand/20 cursor-pointer"
      >
        <Minus className="w-3.5 h-3.5" />
      </button>
      <motion.span
        key={value}
        initial={{ scale: 1.15 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.12 }}
        className="w-7 text-center font-extrabold tabular-nums text-sm"
      >
        {value}
      </motion.span>
      <button
        type="button"
        onClick={onIncrement}
        disabled={value >= max}
        aria-label="Increase quantity"
        className="w-9 h-9 inline-flex items-center justify-center hover:bg-brand/15 active:bg-brand/20 disabled:opacity-40 cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
