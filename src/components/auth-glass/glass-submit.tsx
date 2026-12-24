import { Button, type ButtonProps } from '@/components/button';

export const GlassSubmit = (props: ButtonProps) => (
  <Button type="submit" size="lg" fullWidth className="h-12 rounded-full bg-curtain-lead text-primary hover:bg-white active:bg-white/90" {...props} />
);
