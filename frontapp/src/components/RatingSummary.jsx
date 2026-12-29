/** Average rating and the share of reviews at each star level, computed from the reviews the server returned. */
const RatingSummary = ({ reviews }) => {
  const total = reviews.length;
  const average = total ? reviews.reduce((sum, review) => sum + review.rating, 0) / total : 0;
  const levels = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((review) => review.rating === star).length
  }));

  return (
    <div className="ec-rating-summary" aria-label={`Average rating ${average.toFixed(1)} out of 5 from ${total} reviews`}>
      <div className="ec-rating-score">
        <strong>{average.toFixed(1)}</strong>
        <span>out of 5</span>
        <small>{total} review{total === 1 ? "" : "s"}</small>
      </div>

      <ul className="ec-rating-bars">
        {levels.map(({ star, count }) => (
          <li key={star}>
            <span className="ec-rating-label">{star} star{star === 1 ? "" : "s"}</span>
            <span className="ec-rating-track">
              <span className="ec-rating-fill" style={{ width: `${total ? (count / total) * 100 : 0}%` }} />
            </span>
            <span className="ec-rating-count">{count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default RatingSummary;
