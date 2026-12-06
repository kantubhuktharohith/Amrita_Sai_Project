export const BRANCH_INTERVIEW_PREP = {
    "Computer Science & Engineering": {
        branch: "Computer Science & Engineering",
        shortName: "CSE (Core)",
        topRecruiters: ["Google", "Microsoft", "Amazon", "Infosys", "TCS Digital", "Zoho", "Accenture", "Cognizant", "Oracle"],
        selectionRounds: [
            { round: "Round 1: Online Assessment (OA)", focus: "90-min coding test (2-3 DSA problems) + Quantitative Aptitude & CS Fundamentals MCQs" },
            { round: "Round 2: Technical Interview 1", focus: "Live DSA coding (CoderPad), time & space complexity, edge-case analysis and optimization" },
            { round: "Round 3: Technical Interview 2", focus: "Operating Systems, DBMS, Computer Networks, OOPs and High/Low-Level System Design" },
            { round: "Round 4: HR & Cultural Fit", focus: "STAR method behavioral questions, willingness to learn, teamwork, relocation adaptability" },
        ],
        technicalTopics: [
            { title: "Data Structures & Algorithms", items: ["Arrays, Two Pointers & Sliding Window techniques", "HashMaps, Stacks, Queues & Monotonic Stacks", "Trees, Binary Search Trees & Tries (BFS / DFS)", "Graphs (Dijkstra, BFS, Cycle Detection) & Dynamic Programming", "Big-O Time and Space Complexity analysis"] },
            { title: "Operating Systems & Concurrency", items: ["Paging, Virtual Memory & Page Replacement algorithms", "Deadlock conditions, Prevention & Banker's Algorithm", "Process vs Thread, Multi-threading & Context Switching", "CPU Scheduling algorithms (Round Robin, SJF, Priority)"] },
            { title: "DBMS & SQL Querying", items: ["SQL Joins (INNER, LEFT, RIGHT, FULL) & Subqueries", "Database Normalization (1NF through BCNF)", "ACID properties & Transaction Isolation levels", "B+ Tree Indexing & Query Execution Plans"] },
            { title: "Computer Networks & OOPs", items: ["OSI 7-Layer Model & TCP/IP stack protocols", "TCP 3-Way Handshake vs UDP connectionless transfer", "DNS resolution, HTTP vs HTTPS (TLS/SSL encryption)", "Four pillars of OOPs: Polymorphism, Inheritance, Encapsulation, Abstraction"] },
        ],
        frequentQuestions: [
            { question: "What happens when you type a URL in the browser and press Enter?", keyFocus: "DNS lookup -> TCP 3-way handshake -> TLS negotiation -> HTTP GET -> Server processing -> DOM rendering." },
            { question: "Explain the difference between optimistic and pessimistic locking in databases.", keyFocus: "Optimistic checks version on commit; pessimistic locks rows immediately (SELECT FOR UPDATE)." },
            { question: "What is the difference between a process and a thread, and how does IPC work?", keyFocus: "Processes have separate memory space; threads share process memory. IPC via pipes, shared memory, and sockets." },
            { question: "How would you design a scalable URL shortener like TinyURL?", keyFocus: "Base62 hashing, collision resolution, database schema, Redis caching layer, and load balancing." },
        ],
        portfolioAdvice: [
            "Pin 2-3 production-ready GitHub repositories with live demo links and clean architecture diagrams.",
            "Solve at least 150-200 LeetCode problems (focus on the Blind 75 / NeetCode 150 roadmap).",
            "Highlight competitive programming ratings (LeetCode contest rating, CodeChef, Hackathon wins).",
        ],
    },
    "Computer Science & Engineering (AI & ML)": {
        branch: "Computer Science & Engineering (AI & ML)",
        shortName: "CSE (AI & ML)",
        topRecruiters: ["Google DeepMind", "Microsoft Research", "NVIDIA", "Amazon AWS", "IBM Research", "TCS AI Labs", "Fractal Analytics"],
        selectionRounds: [
            { round: "Round 1: OA & Math Screening", focus: "DSA problem solving + Linear Algebra, Probability, Calculus & ML theory MCQs" },
            { round: "Round 2: Machine Learning Technical", focus: "Loss functions, gradient descent variants, regularization, evaluation metrics (ROC-AUC, F1)" },
            { round: "Round 3: Deep Learning & MLOps Live Coding", focus: "PyTorch/TensorFlow, Transformers, fine-tuning, RAG pipelines, model deployment" },
            { round: "Round 4: Techno-Managerial / HR", focus: "Research paper walkthrough, problem intuition, ethics of AI, behavioral questions" },
        ],
        technicalTopics: [
            { title: "Mathematics for Machine Learning", items: ["Linear Algebra: Eigenvalues, Eigenvectors, SVD, Matrix Decompositions", "Multivariable Calculus: Gradients, Jacobians, Hessians, Chain rule", "Probability & Statistics: Bayes' Theorem, Gaussian distributions, Maximum Likelihood Estimation"] },
            { title: "Classical Machine Learning", items: ["Linear & Logistic Regression, Decision Trees, Random Forests", "Support Vector Machines (Kernel trick), k-Means, PCA Dimensionality Reduction", "Bias-Variance Tradeoff, L1/L2 Regularization, Cross-Validation strategies"] },
            { title: "Deep Learning & Generative AI", items: ["Backpropagation & Optimizers (Adam, RMSProp, SGD with momentum)", "CNNs (ResNet, YOLO), RNNs/LSTMs, Transformer Multi-Head Self-Attention", "Large Language Models (LLMs), RAG pipelines, Vector Databases (Pinecone, ChromaDB)"] },
        ],
        frequentQuestions: [
            { question: "How does the self-attention mechanism work in Transformer models?", keyFocus: "Q, K, V calculation, Softmax(QK^T / sqrt(d_k)) * V, multi-head parallel attention projections." },
            { question: "Explain the mathematical difference between L1 (Lasso) and L2 (Ridge) regularization.", keyFocus: "L1 adds absolute weights penalty causing sparsity/feature selection; L2 adds squared penalty shrinking weights toward zero." },
            { question: "What is the vanishing gradient problem and how do ResNets and ReLU solve it?", keyFocus: "Gradients shrink in deep layers; solved via ReLU constant derivative, skip/residual connections, and batch norm." },
            { question: "How does Retrieval-Augmented Generation (RAG) mitigate LLM hallucinations?", keyFocus: "External knowledge retrieval via embedding semantic search injected into context prompt before LLM generation." },
        ],
        portfolioAdvice: [
            "Host a live HuggingFace Space or Streamlit app demonstrating your trained model.",
            "Maintain public Kaggle notebooks showcasing clean EDA and model evaluation.",
            "If you authored a research paper or preprint, prepare a concise 3-minute executive summary.",
        ],
    },
    "Computer Science & Engineering (AIDS)": {
        branch: "Computer Science & Engineering (AIDS)",
        shortName: "CSE (AIDS)",
        topRecruiters: ["Tiger Analytics", "Mu Sigma", "Fractal", "Amazon", "Deloitte", "EY", "Infosys", "Wipro"],
        selectionRounds: [
            { round: "Round 1: Aptitude & SQL/DSA Assessment", focus: "Complex SQL queries, probability questions, Python data manipulation and analytical logic" },
            { round: "Round 2: Technical Interview 1", focus: "Pandas/NumPy wrangling, SQL Window functions, statistical significance testing, ML algorithms" },
            { round: "Round 3: Business Analytics Case Study", focus: "Metric identification (ROI, CAC, LTV), business problem framing, end-to-end data pipelines" },
            { round: "Round 4: HR & Behavioral Round", focus: "Stakeholder communication, adaptability, teamwork, scenario questions" },
        ],
        technicalTopics: [
            { title: "SQL & Data Manipulation", items: ["Advanced SQL: Window functions (RANK, DENSE_RANK, LEAD, LAG), CTEs, Joins", "Pandas & NumPy: GroupBy, Merging, Pivoting, Vectorized transformations", "Data Cleaning: Imputation, Outlier detection, Handling missing data"] },
            { title: "Applied Statistics & A/B Testing", items: ["Hypothesis Testing: p-values, t-test, Chi-square test, Z-test", "A/B Testing: Sample size determination, Randomization, Statistical significance", "Correlation vs Causation & Regression diagnostics"] },
            { title: "Big Data & Machine Learning", items: ["PySpark basics for distributed datasets", "Tableau / Power BI interactive dashboards", "Supervised classification (XGBoost, LightGBM) and clustering"] },
        ],
        frequentQuestions: [
            { question: "What is the difference between RANK(), DENSE_RANK(), and ROW_NUMBER() in SQL?", keyFocus: "ROW_NUMBER assigns unique numbers; RANK skips ranks on ties; DENSE_RANK leaves no gaps." },
            { question: "How do you design and evaluate an A/B test for a new campus portal feature?", keyFocus: "Define Null/Alt hypothesis, compute sample size, ensure randomized cohorts, track p-value < 0.05." },
            { question: "How do you handle severe class imbalance in a dataset (e.g. fraud detection)?", keyFocus: "SMOTE oversampling, focal loss, class weights, evaluating PR-AUC / F1 instead of Accuracy." },
        ],
        portfolioAdvice: [
            "Publish an interactive dashboard on Tableau Public or Power BI web viewer.",
            "Showcase an end-to-end data pipeline: Raw Data -> SQL Warehouse -> ML Model -> Dashboard.",
        ],
    },
    "Computer Science & Engineering (Data Science)": {
        branch: "Computer Science & Engineering (Data Science)",
        shortName: "CSE (Data Science)",
        topRecruiters: ["Deloitte", "Fractal Analytics", "Amazon", "Flipkart", "PwC", "KPMG", "Accenture AI", "Target"],
        selectionRounds: [
            { round: "Round 1: Online Screening", focus: "SQL speed test, Python data wrangling, Statistics MCQs and Probability" },
            { round: "Round 2: Data Modeling Technical", focus: "Feature selection, ML algorithms, time-series forecasting, SQL window functions" },
            { round: "Round 3: Case Study & Intuition", focus: "Interpreting ambiguous business questions, building KPI dashboards, tradeoff analysis" },
            { round: "Round 4: Fitment & HR Round", focus: "STAR interview, presenting findings to non-technical stakeholders" },
        ],
        technicalTopics: [
            { title: "Statistical & Probability Mastery", items: ["Probability distributions (Normal, Poisson, Binomial)", "Central Limit Theorem and Confidence Intervals", "Hypothesis testing & ANOVA"] },
            { title: "Data Warehousing & SQL", items: ["Star and Snowflake schema design", "Partitioning, Clustering, Indexing optimizations in SQL", "ETL/ELT concepts using dbt and cloud warehouses"] },
            { title: "Time Series & Advanced Modeling", items: ["ARIMA, SARIMA, Prophet, LSTM for sequential data", "Tree Ensembles (Random Forest, Gradient Boosting, XGBoost)", "Clustering techniques (k-Means, DBSCAN, Hierarchical)"] },
        ],
        frequentQuestions: [
            { question: "What is Central Limit Theorem and why is it important in Data Science?", keyFocus: "Sample means distribution approaches normal distribution as sample size increases regardless of population distribution." },
            { question: "Explain the difference between Correlation and Causation.", keyFocus: "Correlation implies simultaneous movement; causation proves one event is the direct result of the other. Confirmed via A/B testing." },
            { question: "How do you evaluate time-series forecasting models?", keyFocus: "MAPE (Mean Absolute Percentage Error), RMSE, MAE, using time-based rolling window validation (no future leakage)." },
        ],
        portfolioAdvice: [
            "Write clean Kaggle notebook walkthroughs with clear Markdown explanations.",
            "Prepare to explain your end-to-end projects within 2 minutes: Context, Problem, Technique, Business Value.",
        ],
    },
    "Computer Science & Engineering (Cyber Security)": {
        branch: "Computer Science & Engineering (Cyber Security)",
        shortName: "CSE (Cyber Security)",
        topRecruiters: ["Palo Alto Networks", "CrowdStrike", "Cisco", "Deloitte Cyber", "PwC", "Wipro CyberSOC", "Quick Heal", "KPMG"],
        selectionRounds: [
            { round: "Round 1: Technical OA & CTF", focus: "Networking, Linux commands, cryptography, port numbers, security principles" },
            { round: "Round 2: Technical Interview 1", focus: "OWASP Top 10, network protocols (TCP/UDP, SSL/TLS, DNS), live log analysis" },
            { round: "Round 3: Practical Scenario / Lab", focus: "Penetration testing methodology, Incident response walkthrough, SIEM triage" },
            { round: "Round 4: HR & Behavioral Round", focus: "Ethics, integrity, NDA compliance, handling pressure during security breaches" },
        ],
        technicalTopics: [
            { title: "Network & Infrastructure Security", items: ["TCP 3-Way Handshake, TCP Flags (SYN, ACK, FIN, RST)", "Firewalls, IDS/IPS (Snort), VPNs, DMZ architecture", "SSL/TLS handshake, Public Key Infrastructure (PKI), Certificates"] },
            { title: "Web & Application Security", items: ["OWASP Top 10 (SQL Injection, XSS, CSRF, IDOR, SSRF)", "Burp Suite: Intercepting, Repeater, Intruder, Decoders", "Authentication mechanisms (OAuth 2.0, JWT, SAML, Multi-Factor)"] },
            { title: "SOC & Incident Response", items: ["SIEM tools (Splunk, Elastic, Wazuh), Log parsing & query language", "MITRE ATT&CK Framework, Cyber Kill Chain", "Malware analysis basics: Static vs Dynamic analysis"] },
        ],
        frequentQuestions: [
            { question: "Walk through an SQL Injection attack and how to prevent it.", keyFocus: "Input tampering bypassing authentication (' OR '1'='1); prevented via Parameterized Queries (Prepared Statements) & ORMs." },
            { question: "How does an SSL/TLS handshake work between client and server?", keyFocus: "ClientHello -> ServerHello (with Certificate & Public Key) -> Client verifies CA -> Pre-master secret -> Symmetric key exchange." },
            { question: "What is Cross-Site Scripting (XSS) and what are its types?", keyFocus: "Stored XSS (saved on server), Reflected XSS (immediate in response), DOM-based XSS (client JS manipulation)." },
            { question: "What steps would you take if a server in the company is hit with Ransomware?", keyFocus: "Isolate host from network immediately -> Preserve memory snapshot -> Triage logs -> Identify entry vector -> Restore from clean offline backup." },
        ],
        portfolioAdvice: [
            "Showcase rankings or badges on TryHackMe, HackTheBox, or CTF competitions.",
            "Document CVE vulnerabilities or bug bounty writeups ethically in a clean portfolio.",
        ],
    },
    "Computer Science & Engineering (Big Data Analytics)": {
        branch: "Computer Science & Engineering (Big Data Analytics)",
        shortName: "CSE (Big Data)",
        topRecruiters: ["Amazon", "Walmart Global Tech", "Flipkart", "Target", "TCS", "Accenture", "Cognizant", "PayPal"],
        selectionRounds: [
            { round: "Round 1: Coding & Distributed Systems OA", focus: "Medium DSA problems + SQL + Java/Scala/Python distributed concepts" },
            { round: "Round 2: Big Data Technical Round", focus: "Spark architecture, RDD vs DataFrame, MapReduce, Kafka message queues" },
            { round: "Round 3: System Design & Pipeline Architecture", focus: "Batch vs Streaming architecture (Lambda/Kappa), Data Lakehouse design, Partitioning" },
            { round: "Round 4: HR & Behavioral Round", focus: "Teamwork, handling production pipeline failures, communication" },
        ],
        technicalTopics: [
            { title: "Distributed Storage & Processing", items: ["Hadoop HDFS architecture (NameNode, DataNode, Replication)", "Apache Spark: Driver, Executors, Tasks, Transformations vs Actions", "Spark Optimization: Broadcast Joins, Shuffle Partitions, Caching vs Persisting"] },
            { title: "Streaming & Messaging Systems", items: ["Apache Kafka: Topics, Partitions, Consumer Groups, Offsets", "Stream processing semantics: At-least-once, At-most-once, Exactly-once", "Delta Lake / Apache Iceberg ACID transactions on object stores"] },
            { title: "Data Pipelines & Orchestration", items: ["Apache Airflow: DAGs, Operators, Sensors, Scheduling", "Cloud Data Warehouses: Snowflake micro-partitioning, BigQuery slots"] },
        ],
        frequentQuestions: [
            { question: "What causes Data Skew in Apache Spark and how do you resolve it?", keyFocus: "Uneven data distribution across partitions; resolved via Salting keys, broadcast joins, or repartitioning." },
            { question: "Explain the architecture of Apache Kafka and how Consumer Groups work.", keyFocus: "Producers publish to topics divided into partitions; consumer group members read mutually exclusive partitions for horizontal scale." },
            { question: "What is the difference between Lambda and Kappa architectures?", keyFocus: "Lambda runs parallel batch and stream pipelines; Kappa processes all data through a single streaming log." },
        ],
        portfolioAdvice: [
            "Build a live streaming project on GitHub demonstrating Kafka -> Spark Streaming -> Database.",
            "Include benchmarks showing pipeline throughput and latency improvements.",
        ],
    },
    "Electronics & Communication": {
        branch: "Electronics & Communication",
        shortName: "ECE",
        topRecruiters: ["Qualcomm", "Texas Instruments", "Intel", "NVIDIA", "Bosch", "MediaTek", "L&T Technology Services", "AMD"],
        selectionRounds: [
            { round: "Round 1: Core ECE & Aptitude Assessment", focus: "Digital Electronics, Verilog, C Programming, Signals, Microprocessors" },
            { round: "Round 2: Technical Interview 1", focus: "Digital Logic Design, Timing analysis (Setup/Hold time), Finite State Machines" },
            { round: "Round 3: Technical Interview 2", focus: "CMOS Inverter, ASIC/FPGA flow, Embedded C/Microcontrollers, Projects walkthrough" },
            { round: "Round 4: HR & Behavioral Round", focus: "Aspiration for core silicon/embedded industry, relocation, communication" },
        ],
        technicalTopics: [
            { title: "Digital Design & VLSI", items: ["Setup Time, Hold Time, Clock Jitter, Clock Skew, Timing violations fix", "Finite State Machines: Mealy vs Moore state machines in Verilog", "CMOS Inverter: VTC curve, Noise margins, Sizing ratio (W/L) of PMOS vs NMOS", "Static Timing Analysis (STA) & ASIC Design Flow (Synthesis to GDSII)"] },
            { title: "Embedded Systems & Microcontrollers", items: ["ARM Cortex-M architecture, Registers, Interrupt Service Routines (ISR)", "Communication Protocols: I2C (Pull-ups, addressing), SPI (4-wire, full duplex), UART", "FreeRTOS: Tasks, Queues, Semaphores, Priority Inversion problem"] },
            { title: "Analog & Signal Processing", items: ["Operational Amplifiers (Op-Amps): Inverting, Non-inverting, Virtual Ground", "Sampling Theorem, Nyquist Rate, Aliasing, FFT basics"] },
        ],
        frequentQuestions: [
            { question: "What is Setup Time and Hold Time? How do you fix Setup and Hold violations?", keyFocus: "Setup: time input must be stable before clock edge (fix: reduce combinational delay / increase clock period); Hold: time input must remain stable after clock edge (fix: insert buffers/delay)." },
            { question: "Why is PMOS typically designed twice as wide as NMOS in a CMOS inverter?", keyFocus: "Electron mobility in silicon is ~2.5x higher than hole mobility; sizing balances rise and fall times for symmetric switching." },
            { question: "Compare I2C and SPI protocols. When would you choose one over the other?", keyFocus: "I2C uses 2 wires (SDA, SCL) with master-slave addressing, slower (~400kHz - 3.4MHz); SPI uses 4 wires, faster (10-50MHz+), full duplex, but requires more pins." },
            { question: "What is Priority Inversion in RTOS and how does Priority Inheritance solve it?", keyFocus: "Low-priority task holding shared mutex blocks high-priority task while medium task preempts; solved by temporarily elevating low-priority task to high priority." },
        ],
        portfolioAdvice: [
            "Include photos or short video demos of hardware prototypes (FPGA boards, custom PCB designs).",
            "Upload clean Verilog code with testbenches and simulation waveforms on GitHub.",
        ],
    },
    "Electrical & Electronics": {
        branch: "Electrical & Electronics",
        shortName: "EEE",
        topRecruiters: ["Schneider Electric", "ABB", "Siemens", "L&T Electrical & Automation", "Tata Power", "BHEL", "NTPC", "Alstom"],
        selectionRounds: [
            { round: "Round 1: Core EEE OA & Aptitude", focus: "Electrical circuit laws, machines, power systems, power electronics, quantitative aptitude" },
            { round: "Round 2: Technical Interview 1", focus: "Transformers, induction motors, circuit analysis, power semiconductor switches" },
            { round: "Round 3: Technical Interview 2", focus: "Substations, protection relays, PLC/SCADA, EV battery charging systems, Projects" },
            { round: "Round 4: HR & Behavioral Round", focus: "Safety consciousness, plant shift adaptability, core power career goals" },
        ],
        technicalTopics: [
            { title: "Electrical Machines & Transformers", items: ["Transformers: Open/Short circuit tests, Efficiency, Voltage regulation, Parallel operation", "Induction Motors: Torque-Slip characteristics, Starting methods, V/f speed control", "Synchronous Machines: V-curves, Inverted V-curves, Hunting phenomenon"] },
            { title: "Power Systems & Protection", items: ["Transmission line models (Short, Medium, Long), Ferranti effect, Skin effect", "Circuit Breakers (SF6, Vacuum), Distance and Differential Protection Relays", "Per-unit system and Symmetrical components fault analysis"] },
            { title: "Power Electronics & EV Drives", items: ["Semiconductors: Thyristors (SCR), MOSFET vs IGBT comparison", "Inverters: PWM techniques, Single/Three-phase VSI", "DC-DC Converters: Buck, Boost, Buck-Boost topologies, MPPT for Solar"] },
        ],
        frequentQuestions: [
            { question: "Why are transformers rated in kVA rather than kW?", keyFocus: "Copper losses depend on current (Amperes) and iron losses depend on voltage (Volts), independent of load power factor." },
            { question: "What is the Ferranti Effect and how is it mitigated?", keyFocus: "Receiving end voltage exceeds sending end voltage during no-load/light load on long lines; mitigated using shunt reactors." },
            { question: "Compare MOSFET vs IGBT for power electronic converter designs.", keyFocus: "MOSFET: voltage-controlled, majority carrier, faster switching, ideal for high frequency & lower voltage (<600V); IGBT: minority carrier, higher power & voltage capacity (>600V), lower conduction losses." },
            { question: "How does regenerative braking work in Electric Vehicles?", keyFocus: "Electric motor functions as a generator during deceleration, converting kinetic energy back into electrical energy stored in the battery." },
        ],
        portfolioAdvice: [
            "Highlight MATLAB / Simulink simulation files and hardware projects (solar charge controllers, inverters).",
            "Mention familiarity with industrial electrical safety standards (IEEE, IEC, NEC).",
        ],
    },
    "Mechanical Engineering": {
        branch: "Mechanical Engineering",
        shortName: "Mechanical",
        topRecruiters: ["Tata Motors", "Mahindra & Mahindra", "L&T", "Hyundai", "JSW Steel", "Caterpillar", "Maruti Suzuki", "Bosch"],
        selectionRounds: [
            { round: "Round 1: Technical & Aptitude Assessment", focus: "Thermodynamics, Strength of Materials, Fluid Mechanics, Engineering Mechanics, CAD basics" },
            { round: "Round 2: Core Mechanical Interview 1", focus: "Stress-strain curves, Mohr's circle, Otto/Diesel cycles, heat exchangers, gear trains" },
            { round: "Round 3: Design & Manufacturing Interview 2", focus: "SolidWorks/CATIA 3D modeling walkthrough, FEA analysis, GD&T, manufacturing feasibility" },
            { round: "Round 4: HR & Behavioral Round", focus: "Shop floor adaptability, hands-on workshop interest, relocation, leadership" },
        ],
        technicalTopics: [
            { title: "Strength of Materials & Machine Design", items: ["Stress-Strain diagram for mild steel (Yield, UTS, Fracture point)", "Mohr's Circle, Theories of Failure (Von Mises, Tresca, Rankine)", "Design of Shafts, Bearings, Keys, and Bolted/Welded joints", "Geometric Dimensioning & Tolerancing (GD&T) datums and symbols"] },
            { title: "Thermodynamics & Heat Transfer", items: ["Laws of Thermodynamics, Carnot theorem, Entropy concept", "IC Engine cycles: Otto, Diesel, Dual, Rankine, Brayton cycle", "Heat Exchangers: LMTD and NTU methods, Conduction/Convection/Radiation laws"] },
            { title: "Fluid Mechanics & Manufacturing", items: ["Bernoulli's equation, Boundary Layer theory, Reynolds number", "Casting defects, Welding metallurgy, CNC machining G-codes and M-codes", "Finite Element Analysis (FEA) boundary conditions and meshing"] },
        ],
        frequentQuestions: [
            { question: "Explain the Von Mises theory of failure. When is it preferred over Tresca?", keyFocus: "Based on maximum distortion energy; preferred for ductile materials under multi-axial stress states because it matches experimental data more closely than Tresca." },
            { question: "Draw and explain the Stress-Strain diagram for Mild Steel under tension.", keyFocus: "Proportional limit -> Elastic limit -> Upper yield point -> Lower yield point -> Ultimate Tensile Strength (UTS) -> Necking -> Fracture point." },
            { question: "Why are diesel engines more thermally efficient than petrol engines?", keyFocus: "Diesel engines operate at higher compression ratios (15-22:1 compared to 8-12:1 in petrol) without risk of pre-ignition/knocking." },
            { question: "What is Cavitation in hydraulic pumps/turbines and how do you prevent it?", keyFocus: "Formation and collapse of vapor bubbles when local pressure drops below vapor pressure; prevented by ensuring adequate Net Positive Suction Head (NPSH)." },
        ],
        portfolioAdvice: [
            "Prepare a clean PDF portfolio containing 3D CAD renders, exploded assemblies, and FEA stress contour plots.",
            "Highlight hands-on fabrication experience (SAE BAJA, Formula Student, robotics competitions, 3D printing).",
        ],
    },
    "Civil Engineering": {
        branch: "Civil Engineering",
        shortName: "Civil",
        topRecruiters: ["L&T Construction", "Tata Projects", "Afcons Infrastructure", "Shapoorji Pallonji", "DLF", "CPWD / PSU", "Sobha Developers"],
        selectionRounds: [
            { round: "Round 1: Technical OA & Aptitude", focus: "Structural analysis, Surveying, Soil mechanics, Concrete technology, fluid mechanics" },
            { round: "Round 2: Technical Interview 1", focus: "Bending moment and shear force diagrams (BMD/SFD), concrete mix design, soil classification" },
            { round: "Round 3: Practical Site & Design Interview 2", focus: "STAAD.Pro / ETABS model explanation, IS Codes (IS 456, IS 800), site safety, bar bending schedule" },
            { round: "Round 4: HR & Fitment Round", focus: "Willingness for on-site execution, rotational shifts, team leadership" },
        ],
        technicalTopics: [
            { title: "Structural Engineering & Concrete", items: ["Shear Force & Bending Moment Diagrams for Cantilever, Simply Supported, and Fixed beams", "Limit State Design vs Working Stress Design in reinforced concrete (IS 456:2000)", "Over-reinforced vs Under-reinforced beam sections (ductility importance)", "Steel Structures: Welded vs Bolted joints, Column buckling, IS 800:2007"] },
            { title: "Geotechnical & Transportation", items: ["Soil Mechanics: Terzaghi's bearing capacity, Consolidation vs Compaction, Liquid/Plastic limits", "Foundation Engineering: Shallow vs Deep (Pile) foundations, settlement calculation", "Highway Engineering: Sight distances (SSD/OSD), Super-elevation calculation in curves"] },
            { title: "Surveying & Construction Management", items: ["Total Station, GPS, Leveling methods, Contour characteristics", "BIM (Revit Architecture / Structure), Clash Detection in Navisworks", "Project Management: Critical Path Method (CPM), PERT, Bar Bending Schedule (BBS)"] },
        ],
        frequentQuestions: [
            { question: "Why do structural engineers always design under-reinforced concrete beams?", keyFocus: "Steel yields before concrete crushes, providing visible deflection warning signs and ductile failure, preventing sudden catastrophic brittle failure." },
            { question: "What is the difference between Compaction and Consolidation of soil?", keyFocus: "Compaction is rapid mechanical expulsion of pore air; Consolidation is gradual time-dependent expulsion of pore water under sustained static load." },
            { question: "Calculate super-elevation on a highway curve. What happens if it is inadequate?", keyFocus: "e + f = v^2 / (127 * R); inadequate super-elevation leads to vehicle overturning or outward skidding due to centrifugal force." },
            { question: "What are the common tests conducted on fresh and hardened concrete on a construction site?", keyFocus: "Fresh concrete: Slump cone test (workability); Hardened concrete: Compressive strength test on 150mm cubes at 7 and 28 days." },
        ],
        portfolioAdvice: [
            "Showcase STAAD.Pro or ETABS models of multi-storey buildings with load calculations.",
            "Highlight site internships with photos, bar bending schedules, and quality assurance logs.",
        ],
    },
};
