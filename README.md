# VIBRATIQ
### Turn Road Vibrations Into Intelligent Energy.

**An Intelligent Vibration-Energy Harvesting Platform Powered by Digital Twins, Predictive Analytics, and Reliability-Aware Engineering.**

<p align="center">
  <strong>Observe. Analyse. Predict. Optimise. Harvest.</strong>
</p>

---

## 1. Overview

VIBRATIQ is an intelligent engineering platform designed to explore the potential of converting vehicle-induced mechanical vibrations into usable electrical energy for low-power automotive electronics.

Every vehicle experiences continuous vibrations due to road irregularities, suspension movement, engine operation, and changing driving conditions. These vibrations represent a potential source of mechanical energy that can be investigated and harvested using suitable energy-conversion mechanisms.

However, vibration-energy harvesting is not simply about generating electricity. The availability of vibration energy varies with road conditions, vehicle dynamics, temperature, operating frequency, and load demand.

VIBRATIQ addresses this challenge through an integrated engineering intelligence platform combining:

- Interactive 3D truck digital twin.
- Vibration and operating-condition intelligence.
- Energy-harvesting simulation.
- Predictive energy analytics.
- Reliability and uncertainty assessment.
- Multi-objective optimisation.
- Thermal and load-response analysis.
- Engineering explainability and audit capabilities.

The platform provides an interactive environment to investigate how vibration-based energy systems can be evaluated, optimised, and designed for dependable low-power applications.

---

## 2. Problem Statement

Modern commercial vehicles contain numerous low-power electronic components, including monitoring sensors, wireless devices, condition-monitoring units, and distributed sensing systems.

These devices require a dependable energy supply.

Conventional battery-powered systems introduce challenges such as:

- Periodic battery replacement.
- Maintenance requirements.
- Power limitations.
- Environmental concerns associated with battery disposal.
- Difficulties in maintaining distributed electronic sensors.
- Dependence on conventional power sources.

At the same time, vehicles continuously experience mechanical vibrations that may contain recoverable energy.

However, several engineering challenges must be addressed:

1. Vibration intensity changes with road conditions.
2. Available energy is intermittent and unpredictable.
3. Harvested power may not satisfy electronic load requirements.
4. Temperature variations can influence system performance.
5. Low-vibration operating periods can cause energy shortages.
6. Cold-start conditions introduce additional energy requirements.
7. Uncertainty must be considered when estimating system reliability.

**The central problem:** How can vehicle-induced vibrations be intelligently analysed and evaluated as a potential energy source while accounting for changing operating conditions, uncertainty, and real-world energy requirements?

---

## 3. Our Solution

VIBRATIQ introduces a simulation-driven engineering intelligence platform that connects vehicle operating conditions, vibration behaviour, energy harvesting, and reliability analysis.

Instead of analysing energy generation in isolation, VIBRATIQ evaluates the complete system lifecycle.

### Core workflow

**Observe → Analyse → Predict → Optimise → Verify**

| Stage | Function |
|---|---|
| Observe | Understand vehicle vibration and operating conditions. |
| Analyse | Evaluate vibration characteristics and energy availability. |
| Predict | Estimate performance, risk, and uncertainty. |
| Optimise | Explore suitable engineering configurations. |
| Verify | Examine reliability, constraints, and simulation outputs. |

The result is a unified digital engineering environment for exploring vibration-energy harvesting applications.

---

## 4. Key Features

### 4.1 Interactive 3D Truck Digital Twin

The 3D truck digital twin serves as the central visual representation of the VIBRATIQ platform.

It provides an interactive engineering environment for understanding the relationship between road-induced vibrations, vehicle components, and potential energy harvesting.

**Capabilities:**
- Three-dimensional truck visualisation.
- Interactive camera movement.
- Component exploration.
- Suspension and chassis visualisation.
- Vibration-wave representation.
- Energy-transfer visualisation.
- Engineering annotations.
- Dynamic operating-condition indicators.

The digital twin is intended to connect the physical vehicle concept with the platform's simulation and analytical modules.

### 4.2 Vibration Intelligence

Analyses vibration characteristics under different operating conditions.

Key parameters include:
- Vibration frequency.
- Acceleration.
- Amplitude.
- Operating conditions.
- Frequency response.
- Vibration patterns.

The module helps investigate how changing vibration characteristics influence potential energy harvesting.

### 4.3 Road Condition Intelligence

Road conditions significantly influence the vibration experienced by a vehicle.

VIBRATIQ incorporates road-condition analysis to investigate how different operating environments affect vibration availability.

Features include:
- Road-condition classification.
- Operating-state transitions.
- Road profile visualisation.
- Vibration response analysis.
- Hidden Markov Model-based state analysis where implemented.

### 4.4 Energy Harvesting Laboratory

The Energy Lab provides an interactive environment for exploring vibration-energy harvesting behaviour.

Capabilities include:
- Adjustable vibration parameters.
- Frequency and amplitude controls.
- Energy-generation estimates.
- Power-output visualisation.
- Energy accumulation analysis.
- Efficiency comparison.

The objective is to understand how operating conditions influence the energy available to support low-power electronics.

### 4.5 Quiet-Stretch Survival Challenge

One of the important challenges in energy harvesting is maintaining operation when vibration availability decreases.

The Quiet-Stretch Survival Challenge investigates system behaviour during extended low-vibration periods.

It evaluates:
- Available stored energy.
- Energy consumption.
- Harvested energy.
- Survival duration.
- Energy deficit.
- Potential failure conditions.

This module highlights the importance of energy reliability rather than focusing only on peak generation.

### 4.6 Risk AI and Uncertainty Analysis

Engineering predictions must account for uncertainty.

VIBRATIQ includes a risk-analysis environment for examining the reliability of simulated operating scenarios.

Features include:
- Monte Carlo simulation.
- Risk distribution analysis.
- Chance-constrained evaluation.
- Conformal uncertainty analysis where implemented.
- Confidence and uncertainty visualisation.
- Risk interpretation.

The purpose is to understand how variations in operating conditions affect system performance and reliability.

### 4.7 Pareto Optimisation

Engineering design often involves competing objectives.

For example, maximising harvested power may introduce trade-offs involving cost, size, efficiency, or reliability.

The Pareto Optimizer explores multiple design configurations and presents trade-offs through a Pareto frontier.

Key capabilities:
- Multi-objective optimisation.
- Design configuration comparison.
- Pareto frontier visualisation.
- Performance trade-off analysis.
- Configuration selection.

### 4.8 Cold-Start Analysis

A system may not always have sufficient stored energy to initiate operation.

The Cold-Start module evaluates:
- Initial energy requirements.
- Available stored energy.
- Startup conditions.
- Energy availability.
- Startup feasibility.
- Scenario comparison.

### 4.9 Thermal Intelligence

Temperature can influence the performance and reliability of energy-harvesting components.

VIBRATIQ includes thermal analysis across a configurable operating range of 0°C to 70°C.

The module explores:
- Temperature-dependent performance.
- Thermal operating conditions.
- Energy-generation variation.
- Thermal response.
- Performance comparison.

### 4.10 Load Burst Analysis

Electronic systems may experience sudden increases in power demand.

The Load Burst module investigates how the energy system responds to temporary high-load conditions.

It examines:
- Sudden demand changes.
- Energy availability.
- Peak load.
- Recovery behaviour.
- Energy deficit.
- System response.

### 4.11 Configuration Comparison

The Compare module allows multiple engineering configurations to be evaluated side by side.

Comparison dimensions include:
- Energy output.
- Efficiency.
- Reliability.
- Risk.
- Operating conditions.
- Performance metrics.

### 4.12 Dataset Management

VIBRATIQ provides dataset-handling capabilities for engineering analysis.

Features:
- CSV dataset upload.
- Dataset preview.
- Synthetic dataset generation.
- Data validation.
- Parameter analysis.
- Dataset-driven exploration where supported.

### 4.13 Audit and Explainability

Engineering decisions should be traceable and understandable.

The Audit module supports:
- JSON export.
- CSV export.
- Simulation input inspection.
- Output interpretation.
- Model assumptions.
- Uncertainty reporting.
- Data provenance.

### 4.14 Hardware-in-the-Loop Adapter

The HIL Adapter provides an interface for exploring hardware-in-the-loop integration.

Potential capabilities include:
- Sensor input configuration.
- Hardware interface configuration.
- Connection status.
- Data-stream visualisation.
- Simulation-to-hardware integration.

Actual hardware connectivity requires compatible physical equipment and a configured communication interface. A simulated connection must not be interpreted as a real hardware connection.

---

## 5. System Architecture

VIBRATIQ follows a modular architecture that connects the visual interface with a shared simulation and analytical workflow.

```text
                 VIBRATIQ PLATFORM
                         |
          +--------------+--------------+
          |                             |
      FRONTEND                    ENGINEERING ENGINE
          |                             |
   +------+------+              +-------+--------+
   |             |              |                |
3D Digital    Dashboard      Vibration       Energy
Twin          Interface      Analysis        Simulation
   |             |              |                |
   +-------------+--------------+----------------+
                         |
                PREDICTIVE ANALYTICS
                         |
          +--------------+--------------+
          |              |              |
       Risk AI        Optimisation    Reliability
          |              |              |
          +--------------+--------------+
                         |
                ENGINEERING OUTPUTS
                         |
          +--------------+--------------+
          |              |              |
       Visualisation   Comparison     Audit & Export
```

### Main architectural components

**Presentation Layer**
- Interactive frontend.
- Responsive dashboards.
- 3D digital twin.
- Charts and engineering visualisations.
- Navigation and user controls.

**Simulation Layer**
- Vibration modelling.
- Energy calculations.
- Operating-condition scenarios.
- Thermal and load analysis.

**Intelligence Layer**
- Predictive analytics.
- Risk estimation.
- Uncertainty analysis.
- Multi-objective optimisation.

**Data Layer**
- Simulation parameters.
- Uploaded datasets.
- Synthetic data.
- Exportable engineering results.

The exact runtime and deployment architecture depend on the configured project implementation.

---

## 6. Technology Stack

The project uses a modern frontend-oriented engineering visualisation stack.

| Technology | Purpose |
|---|---|
| React | Component-based user interface |
| JavaScript / JSX | Application logic |
| Tailwind CSS | Responsive styling |
| Three.js | 3D graphics |
| React Three Fiber | React-based 3D rendering, where configured |
| Drei | 3D scene utilities, where configured |
| GSAP / Framer Motion | Animation and transitions, where configured |
| Charting library | Engineering graphs and data visualisation |
| Vercel | Frontend deployment |
| GitHub | Source-code management |

Only technologies actually configured in the repository should be considered part of the deployed implementation.

---

## 7. Engineering Methodology

VIBRATIQ approaches vibration-energy harvesting as a system-level engineering problem.

### 7.1 Vibration Analysis

The system evaluates vibration characteristics such as:

- Frequency.
- Amplitude.
- Acceleration.
- Operating-state variation.

These parameters help characterise the mechanical environment.

### 7.2 Energy Estimation

The platform evaluates potential energy generation under different simulated operating conditions.

A simplified electrical energy relationship is:

\[
E = P \times t
\]

Where:

- \(E\) = Energy.
- \(P\) = Average power.
- \(t\) = Time.

For a simplified harvesting-efficiency representation:

\[
P_{\text{out}} = \eta P_{\text{in}}
\]

Where:

- \(P_{\text{out}}\) = Electrical output power.
- \(P_{\text{in}}\) = Available input power.
- \(\eta\) = Conversion efficiency.

Actual harvesting performance depends on the physical transducer, mechanical coupling, electrical circuit, operating frequency, and other design conditions.

### 7.3 Reliability Analysis

The system examines whether energy availability can satisfy demand over different operating scenarios.

A basic energy balance is:

\[
E_{\text{net}} =
E_{\text{harvested}} -
E_{\text{consumed}}
\]

A positive balance indicates an energy surplus, while a negative balance indicates an energy deficit over the selected evaluation period.

### 7.4 Uncertainty Evaluation

Monte Carlo methods can be used to evaluate the effect of varying uncertain parameters across multiple simulated scenarios.

This helps investigate:
- Performance variability.
- Energy availability.
- Reliability estimates.
- Risk distributions.

---

## 8. User Interface and Experience

VIBRATIQ uses a premium industrial engineering visual language.

### Design direction

- Midnight aubergine and obsidian backgrounds.
- Molten copper accents.
- Champagne-gold highlights.
- Warm ivory typography.
- Technical grid systems.
- Glass-inspired information panels.
- Interactive 3D elements.
- Smooth cinematic transitions.

### Interactive experience

The interface is designed around:
- Progressive feature presentation.
- Cursor-responsive 3D movement.
- Floating engineering information cards.
- Interactive component exploration.
- Dynamic telemetry.
- Responsive dashboards.

The objective is to make complex engineering concepts easier to explore and communicate.

---

## 9. Application Modules

| Module | Primary Purpose |
|---|---|
| Platform | Overall system overview |
| Digital Twin | Interactive truck visualisation |
| Road AI | Operating-condition analysis |
| Energy Lab | Energy-harvesting simulation |
| Quiet-Stretch | Low-energy survival analysis |
| Risk AI | Uncertainty and reliability |
| Pareto Optimizer | Multi-objective optimisation |
| Cold-Start | Startup energy evaluation |
| Thermal Analysis | Temperature-dependent behaviour |
| Load Burst | Sudden demand analysis |
| Compare | Configuration comparison |
| Dataset | Data upload and management |
| Audit | Explainability and export |
| HIL Adapter | Hardware integration interface |

---

## 10. Installation and Local Setup

### Prerequisites

Install:

- Node.js.
- npm or the package manager specified by the repository.
- Git.
- A modern web browser.

### Step 1: Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/VIBRATIQ.git
```

### Step 2: Enter the project directory

```bash
cd VIBRATIQ
```

### Step 3: Install dependencies

For npm:

```bash
npm install
```

### Step 4: Start the development server

```bash
npm run dev
```

### Step 5: Open the local application

Open the localhost URL printed in the terminal.

### Step 6: Generate a production build

```bash
npm run build
```

If the repository uses a different package manager or scripts, follow the existing project configuration.

---

## 11. Deployment

VIBRATIQ is designed for deployment through Vercel.

### Deployment workflow

1. Push the project to GitHub.
2. Open Vercel.
3. Import the GitHub repository.
4. Configure the correct frontend root directory.
5. Configure the build command.
6. Configure the output directory.
7. Add required environment variables, if applicable.
8. Deploy the project.
9. Verify the production website.

### Production verification

After deployment, verify:

- Homepage loading.
- 3D model loading.
- Image and texture loading.
- Internal navigation.
- Simulation controls.
- Chart rendering.
- Dataset upload.
- Export functionality.
- Responsive layouts.

**Live Demo:** [INSERT VERIFIED VERCEL URL]

**GitHub Repository:** [INSERT REPOSITORY URL]

---

## 12. Applications and Potential Impact

VIBRATIQ explores applications in several areas.

### Automotive Electronics
Potential energy support for selected low-power vehicle electronics.

### Distributed Sensor Networks
Investigation of energy-harvesting approaches for distributed monitoring devices.

### Predictive Maintenance
Analysis of vibration characteristics and changing operating conditions.

### Intelligent Transportation
Exploration of road-condition-dependent energy availability.

### Sustainable Engineering
Investigation of alternative energy sources for low-power applications.

### Industrial Monitoring
Potential extension of vibration-energy harvesting concepts to industrial machinery.

These are potential application areas rather than claims of commercially validated deployment.

---

## 13. Innovation and Differentiation

VIBRATIQ focuses on combining several engineering perspectives into one environment.

**1. System-level thinking**

Rather than considering energy generation alone, the platform examines energy availability, demand, operating conditions, and reliability.

**2. Digital twin integration**

The 3D truck digital twin provides an intuitive representation of the vehicle-based application.

**3. Reliability-aware analysis**

Low-vibration conditions, cold-start requirements, and uncertainty are considered as important engineering challenges.

**4. Multi-objective design exploration**

The Pareto optimisation module helps investigate engineering trade-offs.

**5. Interactive engineering intelligence**

Simulation outputs, visualisations, and explanatory interfaces are brought together in one platform.

**6. Modular extensibility**

The architecture is designed to support future integration with real sensors, physical prototypes, and hardware-in-the-loop systems.

---

## 14. Current Scope and Limitations

VIBRATIQ is a simulation-driven engineering platform.

The following distinctions are important:

- Simulated telemetry is not actual vehicle sensor data.
- Synthetic datasets are not field-measured datasets.
- Predicted energy values are not experimentally validated power output.
- A digital twin visualisation does not establish a physical hardware connection.
- Simulation results depend on the assumptions, parameters, and models used.

Physical validation requires an actual vibration-energy harvesting prototype, calibrated measurement equipment, and controlled or real-world testing.

This distinction is important for responsible engineering evaluation.

---

## 15. Future Enhancements

Potential future developments include:

- Physical vibration-energy harvesting prototype.
- Real vehicle sensor integration.
- Accelerometer-based vibration acquisition.
- Live road-condition data integration.
- Embedded hardware integration.
- Real-time energy measurement.
- Advanced transducer modelling.
- Digital twin calibration using experimental data.
- Edge AI for vibration classification.
- Battery and supercapacitor management.
- Hardware-in-the-loop validation.
- Field testing across different road conditions.
- Advanced reliability optimisation.

---

## 16. Project Vision

Our vision is to investigate how everyday vehicle vibrations can become a useful part of intelligent and sustainable automotive electronics.

VIBRATIQ aims to bridge mechanical energy harvesting, digital twin technology, predictive intelligence, and reliability engineering.

By bringing these disciplines together, the platform provides an environment to explore not only how much energy could be harvested, but also when it may be available, how dependable it could be, and what engineering decisions could improve its usefulness.

**We believe the future of intelligent energy systems lies not only in generating energy, but in understanding, predicting, and managing it.**

---

## 17. Acknowledgements

Developed as an engineering innovation project by **Team ImpactMinds**.

The project explores vibration-energy harvesting through simulation, digital twin visualisation, predictive analytics, and engineering optimisation.

---



## 19. License

Specify the appropriate license for this repository before public distribution. If no license has been selected, all rights remain with the copyright holder by default.

---

<p align="center">
  <strong>VIBRATIQ</strong>
  <br/>
  Turn Road Vibrations Into Intelligent Energy.
  <br/>
  <em>Observe. Analyse. Predict. Optimise. Harvest.</em>
</p>
