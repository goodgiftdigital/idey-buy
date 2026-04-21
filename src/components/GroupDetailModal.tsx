import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Star, Users, Eye, MessageSquare, Calendar, Clock, ExternalLink, Lock } from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
  group: any;
  promoter: any;
  hasBooked: boolean;
  isSelected: boolean;
  onToggleSelect: () => void;
}

export const GroupDetailModal = ({ open, onClose, group, promoter, hasBooked, isSelected, onToggleSelect }: Props) => {
  if (!group) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto animate-scale-in">
        <DialogHeader>
          <DialogTitle className="text-base">{group.group_name}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Promoter mini card */}
          {promoter && (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
              {promoter.profiles?.avatar_url ? (
                <img src={promoter.profiles.avatar_url} alt={promoter.brand_name} className="w-12 h-12 rounded-xl object-cover" />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center text-primary-foreground font-bold">
                  {promoter.brand_name?.[0]?.toUpperCase()}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="font-bold text-sm truncate">{promoter.brand_name}</p>
                  {promoter.is_verified && <ShieldCheck size={12} className="text-primary shrink-0" />}
                </div>
                <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                  <span className="flex items-center gap-0.5"><Star size={10} className="fill-accent text-accent" /> {Number(promoter.avg_rating).toFixed(1)}</span>
                  <span>{promoter.total_orders} orders</span>
                </div>
                {promoter.bio && <p className="text-[10px] text-muted-foreground line-clamp-2 mt-1">{promoter.bio}</p>}
              </div>
            </div>
          )}

          {/* Group stats grid */}
          <div className="grid grid-cols-3 gap-2">
            <div className="p-2 rounded-lg border bg-card text-center">
              <Users size={14} className="mx-auto text-primary mb-1" />
              <p className="text-xs font-bold">{Number(group.members_count).toLocaleString()}</p>
              <p className="text-[9px] text-muted-foreground">Members</p>
            </div>
            <div className="p-2 rounded-lg border bg-card text-center">
              <Eye size={14} className="mx-auto text-primary mb-1" />
              <p className="text-xs font-bold">{Number(group.avg_views).toLocaleString()}</p>
              <p className="text-[9px] text-muted-foreground">Avg views</p>
            </div>
            <div className="p-2 rounded-lg border bg-card text-center">
              <MessageSquare size={14} className="mx-auto text-primary mb-1" />
              <p className="text-xs font-bold">{Number(group.avg_replies).toLocaleString()}</p>
              <p className="text-[9px] text-muted-foreground">Avg replies</p>
            </div>
          </div>

          {/* Niche + tags */}
          <div>
            <p className="text-[10px] text-muted-foreground mb-1">Niche</p>
            <Badge variant="secondary">{group.niche}</Badge>
            {(group.tags || []).length > 0 && (
              <div className="flex gap-1 flex-wrap mt-2">
                {group.tags.map((t: string) => (
                  <Badge key={t} variant="outline" className="text-[9px]">{t}</Badge>
                ))}
              </div>
            )}
          </div>

          {/* Promoter availability */}
          {promoter && (promoter.availability_days?.length > 0 || promoter.availability_times) && (
            <div className="p-2 rounded-lg border">
              <p className="text-[10px] font-bold text-muted-foreground mb-1">Promoter availability</p>
              {promoter.availability_days?.length > 0 && (
                <div className="flex gap-1 flex-wrap mb-1">
                  <Calendar size={11} className="text-muted-foreground mt-0.5" />
                  {promoter.availability_days.map((d: string) => (
                    <Badge key={d} variant="secondary" className="text-[9px]">{d}</Badge>
                  ))}
                </div>
              )}
              {promoter.availability_times && (
                <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                  <Clock size={10} /> {promoter.availability_times}
                </p>
              )}
            </div>
          )}

          {/* Group invite link — shown only if business has booked this group */}
          {group.group_link && (
            hasBooked ? (
              <a
                href={group.group_link}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full"
              >
                <Button variant="secondary" className="w-full text-xs">
                  <ExternalLink size={12} className="mr-1" /> Join group to verify post
                </Button>
              </a>
            ) : (
              <div className="p-2 rounded-lg border border-dashed text-center">
                <Lock size={12} className="mx-auto text-muted-foreground mb-1" />
                <p className="text-[10px] text-muted-foreground">Invite link unlocks after you book this group.</p>
              </div>
            )
          )}

          {/* Proof screenshots */}
          {group.proof_screenshots && group.proof_screenshots.length > 0 && (
            <div>
              <p className="text-[10px] text-muted-foreground mb-1">Proof screenshots</p>
              <div className="grid grid-cols-3 gap-1">
                {group.proof_screenshots.slice(0, 6).map((url: string, i: number) => (
                  <a key={i} href={url} target="_blank" rel="noopener noreferrer">
                    <img src={url} alt={`proof ${i + 1}`} className="w-full h-16 object-cover rounded border hover-scale" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Price + select */}
          <div className="flex items-center justify-between border-t pt-3">
            <div>
              <p className="text-[10px] text-muted-foreground">Price per post</p>
              <p className="text-xl font-bold text-primary">₦{Number(group.price_per_post).toLocaleString()}</p>
            </div>
            <Button
              onClick={onToggleSelect}
              variant={isSelected ? "secondary" : "default"}
            >
              {isSelected ? "Remove from booking" : "Add to booking"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default GroupDetailModal;
