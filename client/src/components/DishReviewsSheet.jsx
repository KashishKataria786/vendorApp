import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, MessageSquare } from 'lucide-react';
import { apiFetch } from '../lib/api.js';
import { Sheet } from './ui/Sheet.jsx';
import { Button } from './ui/Button.jsx';
import { Spinner } from './ui/Spinner.jsx';
import { StarRating } from './StarRating.jsx';

export function DishReviewsSheet({ open, onClose, item, orderPublicId = '', slug = '' }) {
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(5);
  const [customerName, setCustomerName] = useState('');
  const [comment, setComment] = useState('');
  const [formError, setFormError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!open) return;
    setRating(5);
    setComment('');
    setFormError('');
    setSubmitted(false);
  }, [open, item?._id]);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['dish-reviews', item?._id],
    queryFn: () => apiFetch(`/api/public/items/${item._id}/reviews`),
    enabled: open && Boolean(item?._id),
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/api/public/items/${item._id}/reviews`, {
        method: 'POST',
        body: {
          rating,
          customerName: customerName.trim() || undefined,
          comment: comment.trim() || undefined,
          orderPublicId: orderPublicId || undefined,
        },
      }),
    onSuccess: (res) => {
      setSubmitted(true);
      setComment('');
      queryClient.setQueryData(['dish-reviews', item._id], (old) => ({
        ...old,
        ratingAvg: res.ratingAvg,
        ratingCount: res.ratingCount,
        reviews: [res.review, ...(old?.reviews || [])],
      }));
      if (slug) {
        queryClient.invalidateQueries({ queryKey: ['public-vendor', slug] });
      }
      queryClient.invalidateQueries({ queryKey: ['vendor-menu'] });
    },
    onError: (err) => {
      setFormError(err.message);
    },
  });

  function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    if (!rating || rating < 1 || rating > 5) {
      setFormError('Please select 1 to 5 stars.');
      return;
    }
    submitMutation.mutate();
  }

  const avg = data?.ratingAvg ?? item?.ratingAvg ?? 0;
  const count = data?.ratingCount ?? item?.ratingCount ?? 0;
  const reviews = data?.reviews || [];

  return (
    <Sheet
      open={open && Boolean(item)}
      onClose={onClose}
      title={item ? `${item.emoji || '🍽️'} ${item.name}` : 'Dish Reviews'}
      maxWidth="sm:max-w-lg"
    >
      <div className="space-y-5">
        {/* Aggregate Rating Summary */}
        <div className="p-4 rounded-card border border-border bg-background flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
              Customer Rating
            </p>
            <div className="mt-1">
              <StarRating value={avg} count={count} size="md" />
            </div>
          </div>
          <span className="px-3 py-1 rounded-pill bg-surface border border-border text-xs font-bold tabular-nums text-text-secondary">
            {count} {count === 1 ? 'review' : 'reviews'}
          </span>
        </div>

        {/* Write a Review Form */}
        {submitted ? (
          <div className="p-4 rounded-card bg-success-soft border border-success/30 text-success flex items-center gap-2.5 text-sm font-bold">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>Thanks! Your review has been posted.</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-4 rounded-card border border-border bg-surface space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-text-secondary">
              Rate this dish
            </p>

            <div className="flex items-center justify-between gap-2">
              <StarRating value={rating} size="lg" interactive onChange={setRating} />
              <span className="text-xs font-bold text-text-secondary tabular-nums">
                {rating} / 5
              </span>
            </div>

            {formError && (
              <div role="alert" className="p-2.5 rounded-md bg-danger-soft text-danger border border-danger/30 text-xs font-semibold">
                {formError}
              </div>
            )}

            <input
              type="text"
              maxLength={30}
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Your name (optional)"
              aria-label="Your name"
              className="w-full min-h-[40px] px-3 rounded-md border border-border bg-background text-sm text-text-primary focus:border-brand outline-none"
            />

            <textarea
              rows={2}
              maxLength={240}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="How was the taste? (optional)"
              aria-label="Review comment"
              className="w-full p-3 rounded-md border border-border bg-background text-sm text-text-primary focus:border-brand outline-none resize-none"
            />

            <Button type="submit" fullWidth loading={submitMutation.isPending}>
              {submitMutation.isPending ? 'Posting...' : 'Submit Review'}
            </Button>
          </form>
        )}

        {/* Recent Reviews List */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-text-secondary">
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Recent Reviews</span>
          </div>

          {isLoading ? (
            <div className="py-6 flex justify-center">
              <Spinner size="md" label="Loading reviews..." />
            </div>
          ) : error ? (
            <div className="p-4 rounded-card border border-border bg-danger-soft text-center space-y-2">
              <p className="text-xs font-semibold text-danger">{error.message}</p>
              <Button variant="secondary" size="sm" onClick={() => refetch()}>
                Retry
              </Button>
            </div>
          ) : reviews.length === 0 ? (
            <p className="text-xs text-text-muted text-center py-6 border border-dashed border-border rounded-card bg-background">
              No reviews yet. Be the first to rate this dish!
            </p>
          ) : (
            <ul className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {reviews.map((rev) => (
                <li
                  key={rev._id}
                  className="p-3 rounded-card border border-border bg-background space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-text-primary truncate">
                      {rev.customerName || 'Guest'}
                    </span>
                    <StarRating value={rev.rating} size="sm" />
                  </div>
                  {rev.comment && (
                    <p className="text-xs text-text-secondary leading-relaxed">{rev.comment}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Sheet>
  );
}
