/**
 * Metadata for the Interactive Lab demonstrations. Every id in disciplineIds / methodIds /
 * industryIds refers to an existing record in content/taxonomy/taxonomy.json,
 * content/registry/methods.json and content/registry/industries.json (checked by
 * tests/unit/simulations/demos.test.ts).
 */
export interface DemoMeta {
  slug: string;
  title: string;
  /** lucide-react icon component name (PascalCase). */
  icon: string;
  summary: string;
  explanation: string[];
  model: { latex: string[]; description: string };
  parameters: { name: string; description: string }[];
  interpretation: string[];
  disciplineIds: string[];
  methodIds: string[];
  industryIds: string[];
  industryApplications: string[];
  limitations: string[];
  validation: string;
}

const tex = String.raw;

export const DEMOS: DemoMeta[] = [
  {
    slug: "random-walk",
    title: "Random walk and diffusion",
    icon: "Footprints",
    summary: "An ensemble of lattice random walkers whose spreading reveals the binomial, Gaussian and diffusive laws hidden in coin flips.",
    explanation: [
      "A random walker on a lattice takes a unit step to the right with probability p and to the left with probability 1 − p, independently at every time step. Although each path is erratic, the statistics of many walkers are precise: the endpoint after n steps follows a binomial distribution, and by the central limit theorem it approaches a Gaussian.",
      "The mean displacement grows linearly as n(2p − 1) — a drift — while the spread grows like √n. For an unbiased walk (p = ½) the mean-squared displacement grows linearly in time, MSD ∝ t, the hallmark of diffusion. This is the microscopic origin of Fick's law and the heat equation.",
      "The 2D mode moves each walker along a randomly chosen axis, producing an isotropic cloud whose radius grows as √t. Random walks underpin Brownian motion, polymer conformations, stock-price models, search algorithms and Markov chain Monte Carlo.",
    ],
    model: {
      latex: [
        tex`X_n = \sum_{i=1}^{n} \xi_i,\qquad \xi_i = \begin{cases} +1 & \text{prob. } p \\ -1 & \text{prob. } 1-p \end{cases}`,
        tex`P(X_n = x) = \binom{n}{\frac{n+x}{2}} p^{\frac{n+x}{2}} (1-p)^{\frac{n-x}{2}}`,
        tex`\mathbb{E}[X_n] = n(2p-1),\qquad \operatorname{Var}[X_n] = 4np(1-p)`,
        tex`\langle X_n^2 \rangle = n \quad (p = \tfrac12)`,
      ],
      description: "Sum of independent ±1 steps; the endpoint distribution is binomial and converges to a normal distribution with linearly growing variance.",
    },
    parameters: [
      { name: "Step probability p", description: "Probability of a +1 step; p ≠ ½ introduces drift." },
      { name: "Walkers", description: "Number of independent walkers in the ensemble (more walkers → smoother histogram)." },
      { name: "Dimension", description: "1D line or 2D square lattice." },
      { name: "Seed", description: "Seed of the pseudo-random number generator for reproducible runs." },
    ],
    interpretation: [
      "In 1D, the bars are the empirical histogram of walker positions; the dots show the exact binomial probabilities and the curve the normal approximation.",
      "The MSD panel plots ⟨x²⟩ against t. A straight line through the origin with slope 1 (p = ½) is the signature of normal diffusion; a bias adds a quadratic (ballistic) component (2p − 1)²t².",
      "Compare the empirical fraction of + steps with p and the empirical mean displacement with n(2p − 1).",
    ],
    disciplineIds: ["discipline-computational-probability", "discipline-stochastic-simulation", "discipline-computational-statistical-mechanics", "discipline-computational-diffusion-dynamics"],
    methodIds: ["method-stochastic-modeling", "method-monte-carlo-simulation", "method-agent-based-modeling"],
    industryIds: ["industry-financial-services", "industry-materials-science", "industry-pharmaceuticals"],
    industryApplications: [
      "Finance: binomial-tree option pricing and random-walk models of asset prices.",
      "Materials: diffusion of dopants and vacancies in solids.",
      "Pharmaceuticals and biology: molecular diffusion, polymer conformations, animal foraging.",
    ],
    limitations: [
      "Steps are independent and identically distributed: no memory, correlations or heavy-tailed (Lévy) jumps.",
      "Lattice walks reproduce continuous diffusion only at long times and large scales.",
      "Finite ensembles show sampling noise of relative size ~1/√walkers in every statistic.",
    ],
    validation: "Unit tests check that the empirical fraction of + steps matches p, that the ensemble mean matches n(2p − 1) within four standard errors, that the variance matches 4np(1 − p) within 10 %, that the unbiased 2D walk has MSD/t ≈ 1, and that the exact binomial pmf sums to one.",
  },
  {
    slug: "monte-carlo-pi",
    title: "Monte Carlo estimation of π",
    icon: "Target",
    summary: "Random points in a unit square estimate π and expose the universal 1/√N convergence of Monte Carlo methods.",
    explanation: [
      "Draw points uniformly in the unit square. The probability that a point falls inside the quarter disc x² + y² ≤ 1 equals its area, π/4. Counting hits therefore gives an unbiased estimator of π.",
      "Each sample is a Bernoulli trial, so the estimator's standard error is 4√(p(1−p)/N) with p = π/4. Halving the error requires four times as many samples — the 1/√N law that governs all plain Monte Carlo integration, independent of dimension.",
      "That dimension independence is why Monte Carlo dominates high-dimensional integration in physics, finance and Bayesian statistics, while the slow convergence motivates variance reduction, quasi-Monte Carlo and Markov chain methods.",
    ],
    model: {
      latex: [
        tex`\hat\pi_N = \frac{4}{N} \sum_{i=1}^{N} \mathbf{1}\left[x_i^2 + y_i^2 \le 1\right],\quad (x_i, y_i) \sim \mathcal{U}([0,1]^2)`,
        tex`\mathbb{E}[\hat\pi_N] = \pi,\qquad \operatorname{SE}(\hat\pi_N) = 4\sqrt{\frac{\frac{\pi}{4}\left(1-\frac{\pi}{4}\right)}{N}} \approx \frac{1.64}{\sqrt{N}}`,
      ],
      description: "Hit-or-miss Monte Carlo integration of the quarter-disc area.",
    },
    parameters: [
      { name: "Samples per frame", description: "How many points are drawn per animation frame." },
      { name: "Batch size", description: "Number of samples for a large background (Web Worker) run." },
      { name: "Seed", description: "Pseudo-random seed for reproducibility." },
    ],
    interpretation: [
      "Teal points are inside the quarter circle, violet points outside; the running estimate is 4 × (teal / total).",
      "The log–log error plot shows |π̂ − π| against N; the dashed line is the theoretical standard error, slope −½. Individual runs fluctuate around this envelope.",
    ],
    disciplineIds: ["discipline-computational-probability", "discipline-stochastic-simulation", "discipline-computational-statistics", "discipline-scientific-computing"],
    methodIds: ["method-monte-carlo-simulation", "method-numerical-methods", "method-uncertainty-quantification"],
    industryIds: ["industry-financial-services", "industry-insurance", "industry-scientific-research"],
    industryApplications: [
      "Finance: pricing path-dependent derivatives and computing value-at-risk.",
      "Insurance: simulating aggregate claim distributions.",
      "Physics and engineering: radiation transport, uncertainty propagation and reliability analysis.",
    ],
    limitations: [
      "Convergence is slow (error ∝ 1/√N); this toy problem is far better solved analytically.",
      "Quality depends on the pseudo-random generator; the 32-bit generator used here has period 2³² and is suitable only for demonstration.",
    ],
    validation: "Tests check |π̂ − π| < 0.02 at N = 200 000 with a fixed seed, and that the mean absolute error over 30 seeds shrinks by more than 4× when N grows 100× (theory: 10×), staying within three theoretical standard errors.",
  },
  {
    slug: "logistic-map",
    title: "Logistic map and the route to chaos",
    icon: "GitFork",
    summary: "A one-line population model whose period-doubling cascade, bifurcation diagram and Lyapunov exponent illustrate deterministic chaos.",
    explanation: [
      "The logistic map x ↦ r x (1 − x) is a discrete-time model of a population with growth rate r and density-dependent limitation. Despite its simplicity it displays every stage of the transition from order to chaos.",
      "For 1 < r < 3 the orbit settles on the fixed point x* = 1 − 1/r. At r = 3 that fixed point loses stability and a period-2 cycle appears; further period doublings follow at ever-shorter intervals, accumulating at r ≈ 3.5699 with the universal Feigenbaum ratio δ ≈ 4.669.",
      "Beyond the accumulation point the dynamics are mostly chaotic, interspersed with periodic windows such as the period-3 window near r ≈ 3.83. The Lyapunov exponent λ quantifies sensitivity to initial conditions: λ < 0 for stable cycles, λ > 0 for chaos, with λ = ln 2 at r = 4.",
    ],
    model: {
      latex: [
        tex`x_{n+1} = r\,x_n\,(1 - x_n),\qquad x_n \in [0,1],\; r \in [0,4]`,
        tex`x^* = 1 - \frac{1}{r},\qquad |f'(x^*)| = |2 - r| < 1 \iff 1 < r < 3`,
        tex`\lambda = \lim_{N\to\infty} \frac{1}{N} \sum_{n=0}^{N-1} \ln\left| r\,(1 - 2x_n) \right|`,
      ],
      description: "A quadratic one-dimensional map; the bifurcation diagram plots the attractor against r.",
    },
    parameters: [
      { name: "Growth rate r", description: "Control parameter of the map." },
      { name: "Initial value x₀", description: "Starting population fraction." },
      { name: "r range", description: "Window of r values for the bifurcation diagram (zoom into self-similar structure)." },
    ],
    interpretation: [
      "The time series shows the orbit for the selected r: convergence to a point, an oscillation between 2ⁿ values, or aperiodic chaos.",
      "In the bifurcation diagram each vertical slice is the long-run attractor at that r; the vertical marker shows the current r. Dark bands are where the orbit spends most time.",
      "The Lyapunov strip below the diagram is coloured by sign: negative (stable) or positive (chaotic).",
    ],
    disciplineIds: ["discipline-computational-chaos-theory", "discipline-computational-nonlinear-dynamics", "discipline-computational-dynamical-systems", "discipline-computational-population-ecology"],
    methodIds: ["method-dynamical-systems", "method-numerical-methods", "method-time-series-modeling"],
    industryIds: ["industry-agriculture", "industry-scientific-research", "industry-cybersecurity"],
    industryApplications: [
      "Fisheries and agriculture: discrete-generation population models and harvesting policy.",
      "Cryptography: chaotic maps as (weak) pseudo-random sources and in image encryption research.",
      "Science education and research: universality of period doubling in fluids, electronics and lasers.",
    ],
    limitations: [
      "Real populations have stochasticity, age structure and spatial extent not represented here.",
      "Floating-point round-off means long chaotic orbits are shadowed, not exact, trajectories.",
      "The Lyapunov exponent is a finite-time estimate and converges slowly near bifurcation points.",
    ],
    validation: "Tests confirm convergence to 1 − 1/r at r = 2.8, the analytic period-2 cycle at r = 3.2, λ ≈ ln|2 − r| < 0 at r = 2.8 and λ ≈ ln 2 > 0 at r = 4, and the branch count of the bifurcation diagram.",
  },
  {
    slug: "lorenz-attractor",
    title: "Lorenz attractor",
    icon: "Wind",
    summary: "RK4 integration of the Lorenz equations shows a strange attractor and the exponential divergence of nearby trajectories.",
    explanation: [
      "In 1963 Edward Lorenz reduced a model of atmospheric convection to three ordinary differential equations. For the classic parameters σ = 10, ρ = 28, β = 8/3, solutions never settle down nor repeat; they wind around two unstable equilibria on a fractal set — the strange attractor.",
      "Here the system is integrated with the classical fourth-order Runge–Kutta method. Two trajectories start a tiny distance apart; their separation grows roughly as e^{λt} with largest Lyapunov exponent λ ≈ 0.9, until it saturates at the size of the attractor. This is the 'butterfly effect' that limits weather predictability to about two weeks.",
      "Lowering ρ below ≈ 24.74 makes the convective equilibria stable, and below ρ = 1 all motion decays to rest — try it to see how the attractor depends on parameters.",
    ],
    model: {
      latex: [
        tex`\dot x = \sigma (y - x),\quad \dot y = x(\rho - z) - y,\quad \dot z = xy - \beta z`,
        tex`\mathbf{y}_{n+1} = \mathbf{y}_n + \tfrac{h}{6}\left(\mathbf{k}_1 + 2\mathbf{k}_2 + 2\mathbf{k}_3 + \mathbf{k}_4\right)`,
        tex`\delta(t) \approx \delta_0\, e^{\lambda_{\max} t}`,
      ],
      description: "Three coupled nonlinear ODEs integrated with fixed-step RK4.",
    },
    parameters: [
      { name: "σ (Prandtl number)", description: "Ratio of viscous to thermal diffusion." },
      { name: "ρ (Rayleigh number)", description: "Strength of thermal forcing; chaos for ρ ≳ 24.74 with σ = 10, β = 8/3." },
      { name: "β", description: "Geometric aspect-ratio factor." },
      { name: "Time step h", description: "RK4 step size." },
      { name: "Projection", description: "Which pair of coordinates is drawn (x–z shows the butterfly)." },
      { name: "Initial offset δ₀", description: "Separation between the two trajectories' initial conditions." },
    ],
    interpretation: [
      "The accent and teal curves are the two trajectories; for a while they overlap, then they separate and move independently over the attractor.",
      "The lower panel plots log₁₀ of their separation against time: an initial straight-line rise (exponential growth, slope ≈ λ/ln 10) followed by saturation.",
      "The finite-time Lyapunov estimate is the fitted growth rate of ln δ(t).",
    ],
    disciplineIds: ["discipline-computational-chaos-theory", "discipline-computational-nonlinear-dynamics", "discipline-computational-atmospheric-physics", "discipline-numerical-differential-equations"],
    methodIds: ["method-dynamical-systems", "method-differential-equations", "method-numerical-methods", "method-data-assimilation"],
    industryIds: ["industry-weather-forecasting", "industry-climate-technology", "industry-scientific-research"],
    industryApplications: [
      "Weather forecasting: motivates ensemble forecasts and data assimilation to manage sensitivity to initial conditions.",
      "Climate science: a test bed for predictability and model-error studies.",
      "Secure communications research: synchronisation of chaotic oscillators.",
    ],
    limitations: [
      "A drastic truncation of the convection equations; it is not a weather model.",
      "Fixed-step RK4 has local error O(h⁵); for large h trajectories become inaccurate (or unstable) even though they look plausible.",
      "Individual chaotic trajectories are only shadowed by the numerical solution; statistics of the attractor are robust, specific paths are not.",
    ],
    validation: "Tests verify that the generic RK4 step integrates ẏ = −y to 10⁻⁶ accuracy, that Lorenz trajectories remain within the known bounding box of the attractor for 10 000 steps, and that a 10⁻⁸ perturbation grows by more than eight orders of magnitude.",
  },
  {
    slug: "double-pendulum",
    title: "Double pendulum",
    icon: "Activity",
    summary: "The exact equations of motion of a double pendulum, integrated with RK4, with live energy-conservation diagnostics.",
    explanation: [
      "A double pendulum — one pendulum hanging from another — is perhaps the simplest mechanical system that is chaotic. Its Lagrangian yields two coupled second-order nonlinear ODEs for the angles θ₁ and θ₂.",
      "For small swings the motion is a superposition of two normal modes, but at higher energies it becomes chaotic: trajectories from nearly identical starts diverge, and the lower bob flips over the pivot unpredictably.",
      "Because the system is conservative, the total energy should be constant. The numerical energy drift is therefore an honest measure of integration error — reducing the time step should reduce it rapidly (RK4 is fourth-order accurate).",
    ],
    model: {
      latex: [
        tex`\ddot\theta_1 = \frac{-g(2m_1+m_2)\sin\theta_1 - m_2 g \sin(\theta_1 - 2\theta_2) - 2\sin\Delta\, m_2(\dot\theta_2^2 l_2 + \dot\theta_1^2 l_1 \cos\Delta)}{l_1\,(2m_1 + m_2 - m_2\cos 2\Delta)}`,
        tex`\ddot\theta_2 = \frac{2\sin\Delta\left(\dot\theta_1^2 l_1 (m_1+m_2) + g(m_1+m_2)\cos\theta_1 + \dot\theta_2^2 l_2 m_2 \cos\Delta\right)}{l_2\,(2m_1 + m_2 - m_2\cos 2\Delta)}`,
        tex`E = \tfrac12 m_1 l_1^2\dot\theta_1^2 + \tfrac12 m_2\left(l_1^2\dot\theta_1^2 + l_2^2\dot\theta_2^2 + 2 l_1 l_2 \dot\theta_1\dot\theta_2\cos\Delta\right) - (m_1+m_2) g l_1\cos\theta_1 - m_2 g l_2 \cos\theta_2`,
      ],
      description: "Lagrangian equations of motion for point masses on massless rigid rods, with Δ = θ₁ − θ₂.",
    },
    parameters: [
      { name: "θ₁, θ₂", description: "Initial angles from the downward vertical." },
      { name: "m₂ / m₁, l₂ / l₁", description: "Mass and length of the lower pendulum (upper fixed at 1)." },
      { name: "Time step h", description: "RK4 step; larger steps increase energy drift." },
      { name: "Trail length", description: "How much of the lower bob's path is drawn." },
    ],
    interpretation: [
      "The trail of the lower bob shows regular (closed, Lissajous-like) curves at low energy and space-filling erratic paths in the chaotic regime.",
      "Energy drift is |E − E₀| normalised by the system's potential-energy scale; values ≲ 10⁻⁶ indicate an accurate integration.",
    ],
    disciplineIds: ["discipline-computational-classical-mechanics", "discipline-computational-chaos-theory", "discipline-computational-robot-dynamics", "discipline-numerical-differential-equations"],
    methodIds: ["method-differential-equations", "method-dynamical-systems", "method-numerical-methods"],
    industryIds: ["industry-robotics", "industry-aerospace", "industry-automotive"],
    industryApplications: [
      "Robotics: multi-link manipulator dynamics and control (the double pendulum is a two-link arm).",
      "Aerospace: crane and sling-load oscillations, flexible appendages.",
      "Biomechanics and sports: models of leg swing and golf swings.",
    ],
    limitations: [
      "No friction, air resistance or rod mass; real pendulums lose energy.",
      "RK4 is not symplectic: energy drifts slowly rather than oscillating boundedly; symplectic integrators are preferred for very long runs.",
      "Chaotic trajectories are sensitive to round-off; only statistical properties are reproducible over long times.",
    ],
    validation: "Tests check relative energy drift < 10⁻³ over 5 000 steps with h = 10⁻³ from a large-amplitude start, and that a small-amplitude slow normal mode returns to its initial angle after one analytic period 2π/√((g/l)(2 − √2)).",
  },
  {
    slug: "heat-diffusion",
    title: "Heat diffusion with finite differences",
    icon: "Thermometer",
    summary: "Explicit FTCS finite differences for the heat equation, with the stability condition r ≤ ½ (1D) or ¼ (2D) and the blow-up that follows when it is violated.",
    explanation: [
      "The heat equation u_t = α∇²u describes conduction, diffusion of chemicals and many smoothing processes. The simplest numerical scheme replaces the time derivative with a forward difference and the Laplacian with central differences (FTCS).",
      "The scheme is explicit — each new value depends only on old neighbours — and is stable only when the mesh ratio r = αΔt/Δx² is at most ½ in 1D or ¼ in 2D. Von Neumann analysis shows the highest-frequency (checkerboard) mode is multiplied by 1 − 4r per step in 1D: when r > ½ its magnitude exceeds one and round-off noise explodes.",
      "With insulated (zero-flux) boundaries the discrete scheme conserves total heat exactly, a useful correctness check; with fixed-temperature (Dirichlet) boundaries heat leaks out and each sine mode decays exponentially at the rate predicted by Fourier analysis.",
    ],
    model: {
      latex: [
        tex`\frac{\partial u}{\partial t} = \alpha \nabla^2 u`,
        tex`u_i^{n+1} = u_i^n + r\left(u_{i+1}^n - 2u_i^n + u_{i-1}^n\right),\qquad r = \frac{\alpha\,\Delta t}{\Delta x^2}`,
        tex`G(k) = 1 - 4r\sin^2\frac{k\Delta x}{2} \;\Rightarrow\; |G| \le 1 \iff r \le \tfrac12 \;(\text{1D}),\; r \le \tfrac14 \;(\text{2D})`,
      ],
      description: "Forward-Euler in time, second-order central differences in space, on a uniform grid.",
    },
    parameters: [
      { name: "Dimension", description: "1D rod or 2D plate." },
      { name: "Mesh ratio r", description: "αΔt/Δx²; push it past the stability limit to see blow-up." },
      { name: "Boundary condition", description: "Insulated (zero flux, conserves heat) or fixed at zero temperature (Dirichlet)." },
      { name: "Initial condition", description: "Spike, step, sine mode or random field (1D); spots, square or random (2D)." },
      { name: "Grid size", description: "Number of grid points per direction." },
    ],
    interpretation: [
      "1D: the curve is the temperature profile; the faint curve is the initial profile. 2D: colour encodes temperature (diverging colour map when values become negative).",
      "Total heat should stay constant with insulated boundaries and decrease with Dirichlet boundaries. A rapidly growing max |u| or a sawtooth/checkerboard pattern signals numerical instability.",
    ],
    disciplineIds: ["discipline-computational-heat-transfer", "discipline-numerical-differential-equations", "discipline-computational-transport-phenomena", "discipline-computational-diffusion-dynamics"],
    methodIds: ["method-numerical-methods", "method-differential-equations", "method-multiphysics-modeling"],
    industryIds: ["industry-electronics", "industry-semiconductor-manufacturing", "industry-energy", "industry-construction"],
    industryApplications: [
      "Electronics: thermal management of chips and circuit boards.",
      "Semiconductor manufacturing: dopant diffusion and thermal processing.",
      "Buildings and energy: wall insulation, ground heat exchangers and battery thermal runaway studies.",
    ],
    limitations: [
      "Explicit FTCS needs Δt ∝ Δx², which is very restrictive on fine grids; implicit schemes (Crank–Nicolson, backward Euler) are unconditionally stable.",
      "Uniform properties, square grids and simple boundaries only; no convection, sources or phase change.",
      "First-order accurate in time.",
    ],
    validation: "Tests verify exact conservation of total heat with insulated boundaries in 1D and 2D, agreement with the analytic decay e^{−απ²t/L²} of the fundamental sine mode to within 1 %, stability at r = ½ (1D) / ¼ (2D), and blow-up (max |u| > 10⁶) at r = 0.6 (1D) / 0.3 (2D).",
  },
  {
    slug: "network-centrality",
    title: "Network centrality",
    icon: "Network",
    summary: "Degree, closeness, Brandes betweenness, eigenvector centrality and PageRank computed live on Zachary's karate club and other reference graphs.",
    explanation: [
      "Centrality measures formalise different notions of importance in a network. Degree counts direct ties; closeness measures how near a node is to all others; betweenness counts how often a node lies on shortest paths between other pairs; eigenvector centrality and PageRank reward connections to other important nodes.",
      "Betweenness is computed with Brandes' algorithm, which accumulates pair dependencies in O(nm) time instead of enumerating all shortest paths. Eigenvector centrality and PageRank are computed by power iteration, the same principle behind the original Google search ranking.",
      "Zachary's karate club (34 members, 78 ties) is the classic test network: a dispute between the instructor (node 1) and the administrator (node 34) split the club in two. Both leaders top every centrality measure — try the barbell graph to see how betweenness singles out bridges that degree ignores.",
    ],
    model: {
      latex: [
        tex`C_D(v) = \deg(v),\qquad C_C(v) = \frac{n-1}{\sum_{u} d(v,u)}`,
        tex`C_B(v) = \sum_{s \ne v \ne t} \frac{\sigma_{st}(v)}{\sigma_{st}}`,
        tex`\mathbf{x} = \frac{1}{\lambda_1} A\mathbf{x},\qquad \mathrm{PR}(v) = \frac{1-d}{n} + d\sum_{u \to v} \frac{\mathrm{PR}(u)}{k_u}`,
      ],
      description: "Shortest-path (BFS) and spectral (power-iteration) centralities on undirected, unweighted graphs.",
    },
    parameters: [
      { name: "Graph", description: "Karate club, barbell, star, path, cycle or lattice." },
      { name: "Centrality", description: "Measure used for node size and colour." },
      { name: "Damping d", description: "PageRank teleportation parameter." },
    ],
    interpretation: [
      "Node area is proportional to the selected centrality; the darkest nodes are the most central. Hover or focus a row in the ranking table to highlight a node.",
      "Compare rankings across measures: hubs (high degree) are not always brokers (high betweenness).",
    ],
    disciplineIds: ["discipline-computational-network-science", "discipline-computational-graph-theory", "discipline-computational-social-network-analysis", "discipline-brain-network-science"],
    methodIds: ["method-network-modeling", "method-linear-algebra", "method-numerical-methods"],
    industryIds: ["industry-social-media", "industry-telecommunications", "industry-public-health", "industry-cybersecurity"],
    industryApplications: [
      "Social media: influencer identification and information-spread analysis.",
      "Telecommunications and infrastructure: identifying critical routers, substations or junctions.",
      "Public health: prioritising contacts for vaccination or tracing; cybersecurity: lateral-movement risk in networks.",
    ],
    limitations: [
      "Only unweighted, undirected, static graphs are handled.",
      "Exact betweenness is O(nm) — fine for thousands of nodes, but large networks need sampling approximations.",
      "Centrality is context-dependent: the 'right' measure depends on what flows through the network.",
    ],
    validation: "Tests check P5 betweenness = [0, 3, 4, 3, 0], star-graph centre degree, betweenness and closeness, that karate-club nodes 34 and 1 have degrees 17 and 16 and the highest betweenness (node 1 normalised ≈ 0.4376, matching NetworkX), eigenvector and PageRank rankings, and that PageRank sums to one.",
  },
  {
    slug: "random-graph",
    title: "Erdős–Rényi random graphs",
    icon: "Share2",
    summary: "G(n, p) random graphs and the sudden emergence of a giant connected component at mean degree ⟨k⟩ = 1.",
    explanation: [
      "In the Erdős–Rényi model G(n, p) each of the n(n−1)/2 possible edges is present independently with probability p. The mean degree is ⟨k⟩ = p(n − 1) and the degree distribution is binomial, approaching Poisson for large n.",
      "The model's most famous feature is a phase transition: when ⟨k⟩ < 1 all components are small (O(log n)), but as soon as ⟨k⟩ exceeds 1 a single giant component containing a finite fraction S of all nodes appears. S solves S = 1 − e^{−⟨k⟩S}.",
      "This percolation threshold explains, for example, why epidemics need a basic reproduction number above one, and why communication networks suddenly become globally connected as link density increases.",
    ],
    model: {
      latex: [
        tex`P\big((i,j) \in E\big) = p,\qquad \langle k\rangle = p\,(n-1)`,
        tex`P(k) = \binom{n-1}{k} p^k (1-p)^{n-1-k} \;\approx\; e^{-\langle k\rangle} \frac{\langle k\rangle^k}{k!}`,
        tex`S = 1 - e^{-\langle k\rangle S}\quad (S > 0 \iff \langle k\rangle > 1)`,
      ],
      description: "Independent edges; the giant-component fraction follows from a branching-process (mean-field) argument.",
    },
    parameters: [
      { name: "Nodes n", description: "Number of nodes in the drawn graph." },
      { name: "Mean degree ⟨k⟩", description: "Sets p = ⟨k⟩/(n − 1)." },
      { name: "Seed", description: "Pseudo-random seed." },
    ],
    interpretation: [
      "In the network view the giant component is highlighted; small components are faded.",
      "The sweep plot shows the simulated giant-component fraction (points) against ⟨k⟩ with the theoretical curve; note the sharp onset at ⟨k⟩ = 1.",
      "The degree histogram is compared with the Poisson distribution of the same mean.",
    ],
    disciplineIds: ["discipline-computational-network-science", "discipline-computational-graph-theory", "discipline-computational-probability", "discipline-computational-epidemiology"],
    methodIds: ["method-network-modeling", "method-stochastic-modeling", "method-monte-carlo-simulation"],
    industryIds: ["industry-telecommunications", "industry-public-health", "industry-electricity"],
    industryApplications: [
      "Telecommunications: connectivity thresholds of ad hoc and sensor networks.",
      "Public health: epidemic thresholds and herd immunity.",
      "Power grids and infrastructure: null models for robustness and cascading-failure studies.",
    ],
    limitations: [
      "Real networks are clustered and have heavy-tailed degree distributions, unlike G(n, p).",
      "Finite-size effects round the transition; the sharp threshold appears only as n → ∞.",
    ],
    validation: "Tests check the expected edge count, that the largest component holds < 2 % of nodes at ⟨k⟩ = 0.5 and within 0.04 of the theoretical S ≈ 0.797 at ⟨k⟩ = 2 (n = 4000), and that component sizes partition the node set.",
  },
  {
    slug: "preferential-attachment",
    title: "Preferential attachment (Barabási–Albert)",
    icon: "Waypoints",
    summary: "Growth with preferential attachment produces hubs and a scale-free degree distribution P(k) ∝ k⁻³.",
    explanation: [
      "Many real networks — the web, citation networks, protein interactions — contain hubs with far more links than average. The Barabási–Albert model explains this through two ingredients: growth (nodes are added over time) and preferential attachment (new nodes link to existing ones with probability proportional to their degree).",
      "This 'rich-get-richer' mechanism yields a power-law degree distribution P(k) = 2m(m+1)/(k(k+1)(k+2)) ∼ k⁻³, independent of m. Old nodes accumulate links fastest, and the largest degree grows like √n.",
      "Plotting the degree distribution on log–log axes turns a power law into a straight line; the fitted slope estimates −γ. Logarithmic binning and maximum-likelihood fitting are essential because the tail is sparsely populated.",
    ],
    model: {
      latex: [
        tex`\Pi(k_i) = \frac{k_i}{\sum_j k_j}`,
        tex`P(k) = \frac{2m(m+1)}{k(k+1)(k+2)} \sim k^{-3}`,
        tex`\hat\gamma = 1 + N \left[\sum_{i} \ln\frac{k_i}{k_{\min} - \tfrac12}\right]^{-1}`,
      ],
      description: "Linear preferential attachment with m edges per new node, starting from a complete graph on m + 1 nodes.",
    },
    parameters: [
      { name: "m", description: "Edges added by each new node (mean degree ≈ 2m)." },
      { name: "Target size n", description: "Number of nodes to grow to." },
      { name: "Seed", description: "Pseudo-random seed." },
    ],
    interpretation: [
      "The network view (first few hundred nodes) sizes nodes by degree: early nodes become hubs.",
      "The log–log panel shows the log-binned degree distribution, the fitted line and the exact BA prediction; a slope near −3 confirms scale-free behaviour.",
    ],
    disciplineIds: ["discipline-computational-network-science", "discipline-computational-complexity-science", "discipline-computational-graph-theory", "discipline-computational-social-network-analysis"],
    methodIds: ["method-network-modeling", "method-stochastic-modeling", "method-agent-based-modeling", "method-statistical-inference"],
    industryIds: ["industry-social-media", "industry-telecommunications", "industry-biotechnology", "industry-cybersecurity"],
    industryApplications: [
      "Internet and web: modelling hub formation, robustness to random failure and fragility under targeted attack.",
      "Biotechnology: hubs in protein-interaction networks as drug targets.",
      "Social media: follower growth dynamics.",
    ],
    limitations: [
      "Pure BA networks have vanishing clustering and no node ageing or fitness differences.",
      "Whether real networks are truly scale-free is debated; finite samples rarely show clean power laws.",
      "Slope fits on log-binned histograms are biased; the MLE is preferred.",
    ],
    validation: "Tests grow a 10 000-node network with m = 2 and check mean degree ≈ 4, maximum degree > 15 × mean, MLE exponent γ ∈ (2.5, 3.5) and log-binned slope in (−3.7, −2.3).",
  },
  {
    slug: "cellular-automata",
    title: "Cellular automata",
    icon: "Grid3x3",
    summary: "Wolfram's 256 elementary rules and Conway's Game of Life: simple local rules generating fractals, chaos and universal computation.",
    explanation: [
      "A cellular automaton is a grid of cells, each in a finite state, updated synchronously by a local rule. Elementary CAs are one-dimensional with two states and nearest-neighbour rules; the 8 possible neighbourhoods map to a new state, so there are 2⁸ = 256 rules, numbered by Wolfram's code.",
      "Despite their simplicity these rules span Wolfram's four classes: uniform (rule 0), periodic (rule 4), chaotic (rule 30, once used as a random number generator) and complex (rule 110, proven Turing-complete). Rule 90 grown from a single cell draws Pascal's triangle mod 2 — the Sierpiński gasket.",
      "Conway's Game of Life is a two-dimensional CA (birth on 3 neighbours, survival on 2 or 3) that supports still lifes, oscillators, moving gliders and glider guns, and is itself capable of universal computation.",
    ],
    model: {
      latex: [
        tex`s_i^{t+1} = \left\lfloor \frac{R}{2^{\,4 s_{i-1}^t + 2 s_i^t + s_{i+1}^t}} \right\rfloor \bmod 2,\qquad R \in \{0,\dots,255\}`,
        tex`s_{ij}^{t+1} = \begin{cases} 1 & N_{ij} = 3 \text{ or } (s_{ij}^t = 1 \wedge N_{ij} = 2) \\ 0 & \text{otherwise} \end{cases}`,
      ],
      description: "Synchronous deterministic update with periodic (toroidal) boundaries; N is the Moore-neighbourhood live count.",
    },
    parameters: [
      { name: "Mode", description: "Elementary (1D) or Game of Life (2D)." },
      { name: "Rule", description: "Wolfram code 0–255 for elementary automata." },
      { name: "Initial condition", description: "Single cell or random row; Life patterns (glider, gun, R-pentomino, pulsar) or random soup." },
      { name: "Density", description: "Fraction of live cells in random initial conditions." },
    ],
    interpretation: [
      "Elementary mode draws a space–time diagram: each row is one generation, time flows downward.",
      "Life mode shows the current generation on a torus; the population plot tracks live-cell count over time (oscillators give periodic curves, random soups decay to a noisy plateau).",
    ],
    disciplineIds: ["discipline-computational-artificial-life", "discipline-computational-complexity-science", "discipline-computational-emergence", "discipline-computational-pattern-formation"],
    methodIds: ["method-cellular-automata", "method-agent-based-modeling", "method-dynamical-systems"],
    industryIds: ["industry-transportation", "industry-urban-development", "industry-cybersecurity"],
    industryApplications: [
      "Traffic engineering: the Nagel–Schreckenberg CA reproduces jam formation (rule 184 is its deterministic limit).",
      "Urban planning: CA models of land-use change and urban growth.",
      "Cryptography and hardware testing: rule-30-style pseudo-random generators.",
    ],
    limitations: [
      "Periodic boundaries make the world finite: patterns can interact with themselves after wrapping.",
      "Deterministic binary models; physical applications usually need stochastic or multi-state rules.",
    ],
    validation: "Tests check that rule 90 from a single cell has exactly 2^{popcount(t)} live cells in row t (Sierpiński/Pascal mod 2), that rules 0 and 204 behave as annihilator and identity, that the blinker has period 2 and that the glider translates by (1, 1) every four generations, including across the torus seam.",
  },
  {
    slug: "queueing-simulation",
    title: "Queueing: M/M/1 and M/M/c",
    icon: "Users",
    summary: "A discrete-event simulation of Poisson arrivals and exponential service compared live with Erlang C and Little's law.",
    explanation: [
      "Queueing theory predicts congestion in systems where demand arrives randomly: call centres, hospital wards, network routers, checkouts. In the M/M/c queue customers arrive as a Poisson process with rate λ, each of c identical servers works at exponential rate μ, and customers wait in a single first-come-first-served line.",
      "The simulation is a genuine discrete-event simulation: a clock jumps from event to event (next arrival or earliest service completion), updating the queue and accumulating time-weighted statistics. Its long-run averages are compared with exact steady-state results: the Erlang C probability of waiting and Little's law L = λW.",
      "The key lesson is the nonlinearity of congestion. As utilisation ρ = λ/(cμ) approaches one, mean waits grow like 1/(1 − ρ). Pooling servers (one queue, c servers) dramatically reduces waits compared with c separate queues at the same utilisation.",
    ],
    model: {
      latex: [
        tex`\rho = \frac{\lambda}{c\mu} < 1,\qquad a = \frac{\lambda}{\mu}`,
        tex`C(c, a) = \frac{\frac{a^c}{c!}\frac{c}{c-a}}{\sum_{k=0}^{c-1}\frac{a^k}{k!} + \frac{a^c}{c!}\frac{c}{c-a}}`,
        tex`W_q = \frac{C(c,a)}{c\mu - \lambda},\qquad L_q = \lambda W_q,\qquad L = \lambda W = \lambda\left(W_q + \tfrac{1}{\mu}\right)`,
        tex`\text{M/M/1:}\quad W_q = \frac{\rho}{\mu - \lambda}`,
      ],
      description: "Birth–death Markov chain steady state (Erlang C) and Little's law, versus event-driven simulation.",
    },
    parameters: [
      { name: "Arrival rate λ", description: "Mean arrivals per unit time." },
      { name: "Service rate μ", description: "Mean completions per unit time per server." },
      { name: "Servers c", description: "Number of parallel servers (c = 1 gives M/M/1)." },
      { name: "Simulation speed", description: "Simulated time advanced per animation frame." },
    ],
    interpretation: [
      "The top panel shows the servers (filled when busy) and the waiting line; the trace plots the number waiting over recent simulated time.",
      "The metrics table compares simulated and analytic Wq, Lq, L and utilisation. Agreement improves with simulated time; near ρ → 1 convergence is very slow because of long correlation times.",
    ],
    disciplineIds: ["discipline-computational-operations-research", "discipline-healthcare-operations-research", "discipline-computational-telecommunications", "discipline-stochastic-simulation"],
    methodIds: ["method-discrete-event-simulation", "method-stochastic-modeling", "method-monte-carlo-simulation"],
    industryIds: ["industry-telecommunications", "industry-hospitals", "industry-retail", "industry-logistics", "industry-cloud-computing"],
    industryApplications: [
      "Call centres: staffing with Erlang C to meet service-level targets.",
      "Hospitals: emergency department and bed capacity planning.",
      "Cloud computing and networks: server provisioning, packet buffering and latency budgets.",
    ],
    limitations: [
      "Assumes Poisson arrivals and exponential service; real service times are often less variable (use M/G/c, Kingman's formula) and arrivals time-varying.",
      "No abandonment, balking or priorities.",
      "Simulation starts empty, so short runs are biased low (initial transient); there is no warm-up deletion.",
    ],
    validation: "Tests check Erlang C against closed-form values (C = ρ for c = 1, C(2, 1) = 1/3, C(10, 8) ≈ 0.4092 versus the direct formula), that a 300 000-customer M/M/1 run with ρ = 0.5 matches Wq = ρ/(μ − λ) within 10 %, and that an M/M/3 run matches Erlang C Wq and Lq within 10 % and satisfies Little's law on its sample path.",
  },
  {
    slug: "gradient-descent",
    title: "Gradient descent and its variants",
    icon: "TrendingDown",
    summary: "Vanilla gradient descent, momentum and Adam racing across a quadratic bowl, the Rosenbrock valley and Himmelblau's function.",
    explanation: [
      "Gradient descent minimises a function by repeatedly stepping against its gradient. Its behaviour depends on the conditioning of the problem: on an elongated quadratic bowl it zig-zags across the narrow direction, and with too large a learning rate (η > 2/L for curvature L) it diverges.",
      "Momentum (Polyak's heavy ball) accumulates a velocity that damps oscillations and accelerates progress along consistent directions. Adam, the default optimiser of deep learning, rescales each coordinate by a running estimate of the gradient's magnitude, making it robust to poor scaling.",
      "The Rosenbrock function has a curved, flat-bottomed valley leading to the minimum at (1, 1) — easy to find, hard to follow. Himmelblau's function has four minima: where an optimiser ends up depends on its starting point and dynamics.",
    ],
    model: {
      latex: [
        tex`\mathbf{x}_{k+1} = \mathbf{x}_k - \eta \nabla f(\mathbf{x}_k)`,
        tex`\mathbf{v}_{k+1} = \beta \mathbf{v}_k - \eta \nabla f(\mathbf{x}_k),\qquad \mathbf{x}_{k+1} = \mathbf{x}_k + \mathbf{v}_{k+1}`,
        tex`\mathbf{m}_k = \beta_1 \mathbf{m}_{k-1} + (1-\beta_1)\mathbf{g}_k,\quad \mathbf{s}_k = \beta_2 \mathbf{s}_{k-1} + (1-\beta_2)\mathbf{g}_k^2,\quad \mathbf{x}_{k+1} = \mathbf{x}_k - \eta\,\frac{\hat{\mathbf{m}}_k}{\sqrt{\hat{\mathbf{s}}_k} + \epsilon}`,
        tex`f_{\text{Rosenbrock}}(x,y) = (1-x)^2 + 100\,(y - x^2)^2`,
      ],
      description: "First-order optimisers with analytic gradients on classic 2D test functions.",
    },
    parameters: [
      { name: "Function", description: "Quadratic bowl, Rosenbrock or Himmelblau." },
      { name: "Optimiser", description: "Vanilla GD, momentum or Adam." },
      { name: "Learning rate η", description: "Step size (log scale); too large causes divergence." },
      { name: "β / β₁", description: "Momentum coefficient (also Adam's first-moment decay)." },
      { name: "Start point", description: "Click the contour plot to choose a new starting point." },
    ],
    interpretation: [
      "Contours are level sets of f on a logarithmic scale; the path shows iterates; crosses mark known minima.",
      "The loss curve shows f on a log scale against iteration. Straight lines indicate linear convergence; plateaus indicate slow valleys.",
    ],
    disciplineIds: ["discipline-computational-optimization", "discipline-machine-learning", "discipline-deep-learning", "discipline-numerical-analysis"],
    methodIds: ["method-mathematical-optimization", "method-machine-learning", "method-numerical-methods"],
    industryIds: ["industry-artificial-intelligence", "industry-industrial-manufacturing", "industry-energy", "industry-financial-services"],
    industryApplications: [
      "Artificial intelligence: training neural networks with SGD, momentum and Adam.",
      "Manufacturing and energy: parameter estimation and process optimisation.",
      "Finance: calibrating pricing and risk models.",
    ],
    limitations: [
      "Exact (deterministic) gradients; stochastic minibatch noise, the setting where Adam shines, is not modelled.",
      "Two dimensions only; high-dimensional landscapes are dominated by saddle points rather than local minima.",
      "Fixed learning rates; no line search or schedules.",
    ],
    validation: "Tests verify analytic gradients against central finite differences, convergence of GD and momentum to the quadratic minimum to 10⁻⁶, convergence of Adam to (1, 1) on Rosenbrock within 0.05, and divergence of GD for η = 0.25 > 2/L on the quadratic bowl (L = 10).",
  },
];

export function getDemo(slug: string): DemoMeta | undefined {
  return DEMOS.find((d) => d.slug === slug);
}
