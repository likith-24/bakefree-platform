const variantClasses = {
  primary: "primary-btn",
  secondary: "secondary-btn",
  icon: "icon-btn",
  plain: "",
};
export function Button({
  variant = "secondary",
  className = "",
  type = "button",
  children,
  ...props
}) {
  const classes = [variantClasses[variant], className]
    .filter(Boolean)
    .join(" ");
  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  );
}
export function IconButton({
  label,
  className = "",
  type = "button",
  ...props
}) {
  const ariaLabel = props["aria-label"] ?? label;
  return (
    <Button
      variant="icon"
      type={type}
      className={className}
      {...props}
      aria-label={ariaLabel}
    />
  );
}
