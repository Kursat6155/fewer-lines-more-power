# Why fewer lines can carry more power

Prerequisites: fractions for part 1, linear equations for parts 2 and 3, sums of squares for part 4.

## 1. An example you can do in your head

A plant feeds a city. There are two ways: a direct line with a limit of 40 MW, and a detour over two lines with a limit of 100 MW each. All three lines are otherwise equal.

The detour is twice as long, so it has twice the resistance to the flow. Power splits accordingly: 2/3 takes the direct line and 1/3 the detour. If the plant sends 60 MW, the direct line carries 40 MW. **It is full, and nothing more can be sent**, although the detour carries only 20 of its 100 MW.

Now switch the direct line off. Everything takes the detour, and the city gets 100 MW.

Nobody steers the 2/3 and 1/3. That is the whole paradox: a line does not only offer room, it also *pulls* flow towards itself.

## 2. The law behind the split

In the linear ("DC") model that engineers use for quick studies, each town $i$ has an angle $\theta_i$, and the line between $a$ and $b$ carries

$$f_{ab} = s_{ab}(\theta_a - \theta_b)$$

where $s_{ab}$ says how easily the line conducts. In every town, inflow and outflow balance. These linear equations fix all flows. The flows grow in proportion to the power $P$ that is sent, so if $\varphi_l$ is the flow of line $l$ for 1 MW and $c_l$ is its limit, then

$$P_{\max} = \min_l \frac{c_l}{|\varphi_l|}$$

Switching a line changes all the $\varphi_l$ at once. That is why the effect of one switch is hard to guess.

## 3. Limits that no switching can beat

**Free steering is an upper bound.** Suppose that you could steer the flow at will and only had to respect balance and limits. The best result is then a *maximum flow*, which is easy to calculate. Every physical flow is also one of the flows you could steer. So no combination of switches gets above it.

**A single path is a lower bound.** With one plant and one city, switch off everything except one path. Then the path carries as much as its weakest line allows. So the best combination is at least as good as the best path.

| Grid | Lines | All on | Best next step, repeated | **Best combination** | Free steering |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 3 | 60.0 | 100.0 | 100.0 | 140.0 |
| 2 | 9 | 42.8 | 60.7 | 110.0 | 160.0 |
| 3 | 8 | 38.1 | 40.0 | 100.0 | 120.0 |
| 4 | 11 | 67.3 | 80.0 | 130.0 | 160.0 |
| 5 | 12 | 39.7 | 51.4 | 118.1 | 140.0 |

(Values in MW.) The best combination was found by calculating every one of the $2^L$ cases for $L$ lines. That is a proof by exhaustion: slow, but complete, up to the rounding of ordinary computer arithmetic.

Going step by step and always choosing the best switch gets stuck in grids 2 to 5. In general this problem is hard: the time of all known exact methods grows quickly with the size of the grid. Researchers have shown that switching problems of this kind are NP-hard.

## 4. What the grid optimises instead

The grid does not care about our limits. It does solve a minimisation problem, just a different one.

**Theorem (Thomson).** Among all flows that balance in every town, the physical flow has the smallest value of

$$E(f) = \sum_l \frac{f_l^2}{s_l}$$

**Proof.** Let $f$ be the physical flow and $f + g$ another balanced one. Then $g$ is balanced with nothing sent and nothing taken. Expand:

$$E(f + g) = E(f) + 2\sum_l \frac{f_l}{s_l}\thinspace g_l + E(g)$$

In the middle sum, $f_l/s_l$ is the angle difference $\theta_a - \theta_b$. Sort the sum by towns: each $\theta_i$ is multiplied by the net amount of $g$ that leaves town $i$, which is zero. So the middle sum is zero, and $E(f+g) = E(f) + E(g) \ge E(f)$. ∎

**Consequence.** Switch a line *on*. All the old flows are still allowed, with zero on the new line, and new ones join. The minimum of $E$ can only fall. For lines of the same kind, $E$ is a measure of the losses.

So a new line always helps with the quantity that physics cares about, and can hurt the one that we care about. This is the paradox in one sentence.

## 5. From the game to real grids

- **Security comes first.** Operators must keep the grid running when any single line fails without warning. Fewer lines mean less reserve. The maximum in the game ignores this completely.
- **Real grids are not linear.** Voltage, reactive power and stability set further limits.
- **Real plants can shift their output.** Here one plant sends everything and the cities share it in fixed parts.
- **Switching itself has a cost** and is not done every minute.

The effect is still real. It has been studied in detail for alternating current grids, and optimal switching is an active field.

## Sources

- D. Braess, ["Über ein Paradoxon aus der Verkehrsplanung"](https://doi.org/10.1007/BF01918335), *Unternehmensforschung* 12 (1968): the original paradox, for road traffic.
- E. B. Fisher, R. P. O'Neill, M. C. Ferris, ["Optimal transmission switching"](https://doi.org/10.1109/PES.2009.5275905), *IEEE Power & Energy Society General Meeting* (2009).
- K. Lehmann, A. Grastien, P. Van Hentenryck, ["The Complexity of DC-Switching Problems"](https://arxiv.org/abs/1411.4369), arXiv:1411.4369 (2014).
- B. Schäfer and co-workers, ["Understanding Braess' Paradox in power grids"](https://doi.org/10.1038/s41467-022-32917-6), *Nature Communications* 13 (2022).

The results are known. This project adds a playable version with proven maxima and short proofs in one place.
