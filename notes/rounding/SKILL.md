# Outward rounding | 向外取整

Use nonnegative integer ticks and half-open spans [start,end). Intersect the withheld span with the clip in source coordinates first. Touching endpoints have no common duration. For forward linear playback map the clipped endpoints by t = outputStart + (s - sourceStart) × outputLength / sourceLength.

Floor the left endpoint and ceil the right with integer arithmetic. A tick is a cell, so half a tick of exposure still requires review. At double speed, [1801,2200) inside source [1600,2400) laid over output [5000,5400) maps to [5100.5,5300), requiring [5100,5300). Never round both ends to nearest.

先在原素材上求交，再将开头向下取整、结尾向上取整。仅端点相接无需扩大。
