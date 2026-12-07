# Trips and Bunch coverage exchanges

The tests mirror the formation on the left and right high school hashes at the offense’s 30-yard line on first-and-10. Stock film uses seed 27. Receiver numbers reflect the snap alignment, with No. 1 widest on the side of the formation. The matrix uses synthetic plays for coach review.

| Matchup | Read and expected film | Control |
| --- | --- | --- |
| Trips Four Verticals vs. Trips Poach · Solo | The trips-side safety stays over No. 3 and can shade No. 2 while the backside safety closes. When the backside safety is over No. 3 and in reach, the trips-side safety can carry No. 2. | A backside safety who is wide, underneath, blocked or assigned to the single receiver gives no release cue. |
| Trips Sail vs. Cover 3 Match · Rip/Liz | Fast No. 3 pulls the seam defender out. The post caps No. 2 while the hook gains leverage on that seam. | A hook with the correct match but still underneath the seam leaves the post on No. 2. |
| Bunch Switch Verticals vs. Bunch Box | The inside safety caps the point's live inside stem. Once the outside corner takes that route and reaches its top shoulder, the safety can take the other inside vertical. | The safety keeps the first stem when the corner has declared it from too far away. |
| Bunch Spot vs. Bunch Box | The apex takes the quick out. The inside safety caps the vertical stem. | A wider split uses the existing Quarters fallback when the bunch check is absent. |
| Trips Sail vs. Trips Special · Stubbie | An early No. 3 out goes to the apex. The safety stays over No. 2 vertical. | With No. 3 vertical, the safety carries No. 3 and the apex reads No. 2. |
| Trips vs. Palms · 2 Read | An early No. 2 out sends the corner to No. 2 and the safety over No. 1. | With No. 2 and No. 1 vertical, the safety stays over No. 2 and the corner carries No. 1. |

The model checks that the helper has the call’s match on that receiver, is free of a block, is within 4.4 yards laterally and is at least 0.12 yards deeper. These are the board’s thresholds for an over-the-top exchange. [Regression tests](../tests/trips-bunch-coverage.test.mjs) · [Coaching references](../FOOTBALL_ENGINE.md#coaching-references)

## Run the pinned rep on iPad

1. Save the practice file to Files and open a Blitz Board build with coverage v6. [Trips Poach practice file](examples/trips-poach-practice.json)
2. Open **Practice**, expand **Script settings and sharing**, and tap **Import script**. Select the file and tap **Watch** on **Trips Four Verticals vs. Trips Poach**.
3. Open **Coverage → Film events**. Tap **SS stayed over H and Y** around **0.63 s**, then **SS passed H over the top to FS** around **1.47 s**. The first frame shows SS protecting H, the trips No. 3. At the exchange FS is over H and SS can turn to Y, the trips No. 2.

The file pins Gun Trips Right against Trips Poach · Solo on the left high school hash with seed 27 and coverage version 6. You can also select the stock calls and hash on the board and tap **Run play**.
