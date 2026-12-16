export const VIVA_SUBJECTS_BY_BRANCH = {
  "Computer Science & Engineering": [
    {
      subject: "Data Structures & Algorithms Lab",
      questions: [
        {
          id: "cse-dsa-1",
          difficulty: "Basic",
          question: "What is the difference between a stack and a queue, and where are they used?",
          answer:
            "A stack follows LIFO (Last-In, First-Out) and is used in function call stacks, recursion, expression evaluation, and undo operations. A queue follows FIFO (First-In, First-Out) and is used in CPU scheduling, print spooling, and BFS traversal.",
          tip: "Mention real-world OS or compiler examples to impress the examiner.",
        },
        {
          id: "cse-dsa-2",
          difficulty: "Intermediate",
          question: "Why is QuickSort preferred over MergeSort for arrays even though its worst-case is O(n²)?",
          answer:
            "QuickSort is an in-place algorithm requiring O(log n) auxiliary stack space, whereas MergeSort needs O(n) extra memory. With randomized or median-of-three pivot selection, QuickSort achieves O(n log n) average time with better cache locality.",
          tip: "Contrast space complexity (O(log n) vs O(n)) and cache performance.",
        },
        {
          id: "cse-dsa-3",
          difficulty: "Intermediate",
          question: "How does a Hash Table handle collisions?",
          answer:
            "Collisions are handled mainly via Separate Chaining (storing a linked list or balanced tree at each bucket) or Open Addressing (probing for the next free slot using linear probing, quadratic probing, or double hashing).",
          tip: "Be ready to explain load factor and rehashing.",
        },
      ],
    },
    {
      subject: "Database Management Systems (DBMS) Lab",
      questions: [
        {
          id: "cse-dbms-1",
          difficulty: "Basic",
          question: "What are ACID properties in a database transaction?",
          answer:
            "Atomicity (all-or-nothing execution), Consistency (valid state transitions), Isolation (concurrent transactions do not interfere), and Durability (committed changes persist even after a crash).",
          tip: "Give a banking transfer example for Atomicity and Isolation.",
        },
        {
          id: "cse-dbms-2",
          difficulty: "Intermediate",
          question: "What is the difference between 3NF and BCNF?",
          answer:
            "A table is in 3NF if every non-prime attribute is non-transitively dependent on every candidate key. BCNF is stricter: for every functional dependency X -> Y, X must be a superkey, even if Y is a prime attribute.",
          tip: "State the rule: 'In BCNF, the left-hand side of every non-trivial FD must be a superkey.'",
        },
        {
          id: "cse-dbms-3",
          difficulty: "Basic",
          question: "What is the difference between DELETE, TRUNCATE, and DROP?",
          answer:
            "DELETE is DML and removes specific rows using a WHERE clause (can be rolled back). TRUNCATE is DDL and removes all rows quickly without logging individual row deletions. DROP removes the entire table structure and data.",
          tip: "Highlight DML vs DDL and rollback behavior.",
        },
      ],
    },
    {
      subject: "Operating Systems & Networks Lab",
      questions: [
        {
          id: "cse-os-1",
          difficulty: "Intermediate",
          question: "What are the four necessary conditions for a deadlock?",
          answer:
            "Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait. Breaking any one of these four conditions prevents deadlock.",
          tip: "Also know Banker's Algorithm as a deadlock avoidance method.",
        },
        {
          id: "cse-os-2",
          difficulty: "Basic",
          question: "What is the difference between TCP and UDP?",
          answer:
            "TCP is connection-oriented, reliable, and guarantees ordered delivery via handshakes, acknowledgments, and congestion control. UDP is connectionless, faster, and used for real-time streaming, DNS, and gaming where speed matters over guaranteed delivery.",
          tip: "Mention the TCP 3-way handshake (SYN, SYN-ACK, ACK).",
        },
      ],
    },
    {
      subject: "Final Year Project Viva",
      questions: [
        {
          id: "cse-proj-1",
          difficulty: "Basic",
          question: "What real-world problem does your project solve, and why did you choose this tech stack?",
          answer:
            "State the problem clearly in 2 sentences, explain the limitations of existing solutions, and justify your tech stack based on scalability, team familiarity, ecosystem support, and deployment cost.",
          tip: "Keep your explanation crisp (under 45 seconds) and avoid reading slides word-for-word.",
        },
        {
          id: "cse-proj-2",
          difficulty: "Advanced",
          question: "How did you test your system and handle edge cases or security?",
          answer:
            "Explain unit/integration testing, input validation, authentication/authorization checks, error handling for failed network/DB calls, and how your system behaves under invalid or empty inputs.",
          tip: "Examiners love concrete examples of a bug you found and fixed during testing.",
        },
      ],
    },
  ],
  "Computer Science & Engineering (AI & ML)": [
    {
      subject: "Machine Learning Lab",
      questions: [
        {
          id: "aiml-1",
          difficulty: "Basic",
          question: "What is the bias-variance tradeoff?",
          answer:
            "High bias causes underfitting (model is too simple to capture patterns). High variance causes overfitting (model memorizes noise in training data). Good generalization balances both.",
          tip: "Mention regularization (L1/L2) and cross-validation as ways to reduce variance.",
        },
        {
          id: "aiml-2",
          difficulty: "Intermediate",
          question: "Why do we use Precision, Recall, and F1-Score instead of just Accuracy?",
          answer:
            "In imbalanced datasets (e.g., 99% negative, 1% positive), a dummy model predicting all negatives gets 99% accuracy. Precision measures positive prediction correctness, Recall measures how many actual positives were caught, and F1 is their harmonic mean.",
          tip: "Be ready to write the formulas for Precision and Recall from a confusion matrix.",
        },
      ],
    },
    {
      subject: "Deep Learning & Neural Networks Lab",
      questions: [
        {
          id: "aiml-dl-1",
          difficulty: "Intermediate",
          question: "Why is ReLU preferred over Sigmoid in hidden layers?",
          answer:
            "Sigmoid squashes inputs to (0,1), causing vanishing gradients in deep networks. ReLU (max(0, x)) preserves gradient flow for positive values and is computationally cheaper.",
          tip: "Also mention the 'Dying ReLU' problem and Leaky ReLU as a fix.",
        },
      ],
    },
  ],
  "Computer Science & Engineering (AIDS)": [
    {
      subject: "AI & Data Science Lab",
      questions: [
        {
          id: "aids-1",
          difficulty: "Basic",
          question: "What is the difference between supervised, unsupervised, and reinforcement learning?",
          answer:
            "Supervised learning trains on labeled data (classification/regression). Unsupervised learning finds hidden structure in unlabeled data (clustering/PCA). Reinforcement learning learns optimal actions via rewards and penalties in an environment.",
          tip: "Give one algorithm example for each (e.g., Random Forest, K-Means, Q-Learning).",
        },
        {
          id: "aids-2",
          difficulty: "Intermediate",
          question: "How do you handle missing values and outliers in a dataset?",
          answer:
            "Missing values can be imputed (mean/median/mode, KNN imputer) or dropped if sparse. Outliers are detected via IQR or Z-score and handled via capping, transformation (log), or robust models.",
          tip: "Mention that median is preferred over mean when data is skewed.",
        },
      ],
    },
  ],
  "Computer Science & Engineering (Data Science)": [
    {
      subject: "Data Analytics & Visualization Lab",
      questions: [
        {
          id: "ds-1",
          difficulty: "Basic",
          question: "What is the difference between normalization and standardization?",
          answer:
            "Normalization (Min-Max scaling) rescales features to [0, 1] and is sensitive to outliers. Standardization (Z-score) centers data at mean 0 and standard deviation 1, which works better for algorithms assuming Gaussian distributions.",
          tip: "Mention that tree-based models don't require scaling, whereas KNN/SVM/PCA do.",
        },
        {
          id: "ds-2",
          difficulty: "Intermediate",
          question: "What is Principal Component Analysis (PCA) used for?",
          answer:
            "PCA is a dimensionality reduction technique that projects correlated features onto orthogonal principal components ordered by the variance they explain.",
          tip: "Always mention standardizing features before applying PCA.",
        },
      ],
    },
  ],
  "Computer Science & Engineering (Cyber Security)": [
    {
      subject: "Network Security & Cryptography Lab",
      questions: [
        {
          id: "cs-1",
          difficulty: "Basic",
          question: "What is the difference between symmetric and asymmetric encryption?",
          answer:
            "Symmetric encryption (e.g., AES) uses the same key for encryption and decryption and is fast for bulk data. Asymmetric encryption (e.g., RSA, ECC) uses a public/private key pair and solves key distribution.",
          tip: "Explain how TLS combines both: asymmetric for key exchange, symmetric for session data.",
        },
        {
          id: "cs-2",
          difficulty: "Intermediate",
          question: "What is SQL Injection and how do you prevent it?",
          answer:
            "SQL Injection occurs when untrusted user input is concatenated directly into SQL queries, allowing attackers to alter query logic. It is prevented using parameterized queries (prepared statements) and strict input validation.",
          tip: "Mention OWASP Top 10 and principle of least privilege on DB accounts.",
        },
      ],
    },
  ],
  "Computer Science & Engineering (Big Data Analytics)": [
    {
      subject: "Big Data & Distributed Computing Lab",
      questions: [
        {
          id: "bda-1",
          difficulty: "Basic",
          question: "How does HDFS achieve fault tolerance?",
          answer:
            "HDFS splits large files into blocks (default 128 MB) and replicates each block across multiple DataNodes (default replication factor 3) across different racks.",
          tip: "Mention NameNode (metadata) vs DataNode (actual blocks).",
        },
        {
          id: "bda-2",
          difficulty: "Intermediate",
          question: "Why is Apache Spark faster than Hadoop MapReduce?",
          answer:
            "Spark performs in-memory computation using RDDs/DataFrames and optimizes execution plans with a DAG engine, avoiding MapReduce's heavy disk I/O between every map and reduce stage.",
          tip: "Explain lazy evaluation in Spark transformations vs actions.",
        },
      ],
    },
  ],
  "Electronics & Communication": [
    {
      subject: "Digital Electronics & VLSI Lab",
      questions: [
        {
          id: "ece-1",
          difficulty: "Basic",
          question: "What is the difference between combinational and sequential circuits?",
          answer:
            "Combinational circuits (adders, multiplexers) depend only on current inputs. Sequential circuits (flip-flops, counters) depend on both current inputs and previous states stored in memory.",
          tip: "Give one IC or Verilog example for each.",
        },
        {
          id: "ece-2",
          difficulty: "Intermediate",
          question: "What are setup time and hold time in a flip-flop?",
          answer:
            "Setup time is the minimum time data must be stable before the active clock edge. Hold time is the minimum time data must remain stable after the clock edge to avoid metastability.",
          tip: "Mention that hold time violations cannot be fixed by lowering clock frequency.",
        },
      ],
    },
    {
      subject: "Signals & Communication Lab",
      questions: [
        {
          id: "ece-3",
          difficulty: "Basic",
          question: "State the Nyquist Sampling Theorem.",
          answer:
            "A band-limited signal with maximum frequency f_max can be perfectly reconstructed from its samples if the sampling frequency f_s >= 2 * f_max. Sampling below this causes aliasing.",
          tip: "Mention anti-aliasing low-pass filters used before ADCs.",
        },
      ],
    },
  ],
  "Electrical & Electronics": [
    {
      subject: "Electrical Machines & Power Systems Lab",
      questions: [
        {
          id: "eee-1",
          difficulty: "Basic",
          question: "Why is a transformer rated in kVA instead of kW?",
          answer:
            "Copper losses depend on current (I²R) and core losses depend on voltage, both independent of the load power factor. Therefore, transformer heating depends on apparent power (kVA).",
          tip: "This is one of the most frequently asked EEE viva questions!",
        },
        {
          id: "eee-2",
          difficulty: "Intermediate",
          question: "Why is power transmitted at high voltage?",
          answer:
            "For a given power (P = VI cosφ), increasing voltage reduces current, which drastically reduces I²R line losses, voltage drop, and required conductor cross-section.",
          tip: "Mention that losses are proportional to I² (square of current).",
        },
      ],
    },
  ],
  "Mechanical Engineering": [
    {
      subject: "Thermodynamics & Fluid Mechanics Lab",
      questions: [
        {
          id: "mech-1",
          difficulty: "Basic",
          question: "What is the difference between Otto cycle and Diesel cycle?",
          answer:
            "In the Otto cycle (petrol engines), heat addition occurs at constant volume using spark ignition. In the Diesel cycle, heat addition occurs at constant pressure using compression ignition.",
          tip: "Be ready to sketch the P-V and T-S diagrams.",
        },
        {
          id: "mech-2",
          difficulty: "Intermediate",
          question: "What is Reynolds number and what does it signify?",
          answer:
            "Reynolds number (Re = ρVD/μ) is the ratio of inertial forces to viscous forces. In pipe flow, Re < 2000 indicates laminar flow, 2000–4000 is transitional, and Re > 4000 is turbulent flow.",
          tip: "State the physical meaning (inertial vs viscous) before quoting the numbers.",
        },
      ],
    },
  ],
  "Civil Engineering": [
    {
      subject: "Concrete Technology & Surveying Lab",
      questions: [
        {
          id: "civil-1",
          difficulty: "Basic",
          question: "What is the purpose of the slump cone test?",
          answer:
            "The slump cone test measures the workability and consistency of fresh concrete before it sets, ensuring proper placement and compaction.",
          tip: "Know typical slump values (e.g., 25–75 mm for mass concrete, 75–100 mm for beams/columns).",
        },
        {
          id: "civil-2",
          difficulty: "Intermediate",
          question: "What is the difference between nominal mix and design mix concrete?",
          answer:
            "Nominal mix (e.g., M15, M20) uses fixed standard proportions by volume/weight for small works. Design mix (M25 and above) is scientifically proportioned based on lab tests for target strength and durability.",
          tip: "Reference IS 456:2000 and IS 10262 guidelines.",
        },
      ],
    },
  ],
};
