// The ELEC 4503 formula sheet, transcribed line by line from ELEC4503_Midterm_Formula_Sheet.pdf (Fall 2026).
// Steps point at a line by id ({sheet: 'wg.fc'}); in Exam mode the player picks that line from here.
// If the final's sheet differs, change this file: levels only refer to ids.
const r = String.raw;

export default {
  title: 'ELEC 4503A RF Line & Antenna: Formula Sheet (Fall 2026)',
  sections: [
    {
      title: 'Constants and basics',
      lines: [
        { id: 'c.consts', name: 'Constants', tex: r`\begin{gathered}\varepsilon_0=8.854\times10^{-12}\ \text{F/m},\quad \mu_0=4\pi\times10^{-7}\ \text{H/m},\\ c=3\times10^{8}\ \text{m/s}\end{gathered}` },
        { id: 'c.eta', name: 'Free-space impedance and wavenumber', tex: r`\eta_0=\sqrt{\mu_0/\varepsilon_0}\approx377\ \Omega,\quad \omega=2\pi f,\quad \beta=\omega/c=2\pi/\lambda` },
        { id: 'c.lambda', name: 'Wavelength', tex: r`\lambda=c/f,\quad \lambda=v_p/f;\qquad 1\ \text{Np}=8.686\ \text{dB}` },
        { id: 'c.db', name: 'Decibels', tex: r`\text{dB}=20\log_{10}|V_2/V_1|=10\log_{10}(P_2/P_1)` },
      ],
    },
    {
      title: 'Rectangular waveguides (TEn0)',
      lines: [
        { id: 'wg.beta', name: 'Propagation constant', tex: r`\beta_z=\sqrt{\left(\frac{\omega}{c}\right)^2-\left(\frac{n\pi}{a}\right)^2}` },
        { id: 'wg.fc', name: 'Cutoff frequency, TEn0', tex: r`f_{c,n}=\frac{n\,c}{2a}` },
        { id: 'wg.cutoffs', name: 'The first cutoffs', tex: r`\begin{gathered}\text{TE}_{10}:\ f_{c1}=c/(2a);\quad \text{TE}_{20}:\ f_{c2}=c/a;\\ \text{TE}_{01}:\ f_{c01}=c/(2b)\end{gathered}` },
        { id: 'wg.field', name: 'Field shape', tex: r`E_y\propto\sin(n\pi x/a)\,e^{-j\beta_z z}` },
        { id: 'wg.band', name: 'Dominant (single-mode) band', tex: r`\begin{gathered}\text{dominant band }(a>2b):\\ f_{c1}\lt f\lt f_{c2},\quad \Delta f=c/(2a)\end{gathered}` },
        { id: 'wg.diel', name: 'Dielectric-filled guide', tex: r`\beta_z=\sqrt{\varepsilon_r\left(\frac{\omega}{c}\right)^2-\left(\frac{\pi}{a}\right)^2},\qquad f_c^{(\varepsilon_r)}=f_c^{(\text{air})}/\sqrt{\varepsilon_r}` },
        { id: 'wg.vel', name: 'Guide wavelength and velocities', tex: r`\lambda_g=2\pi/\beta_z,\quad v_p=\omega/\beta_z,\quad v_g=c^2/v_p\ \ (\text{air})` },
        { id: 'wg.zdef', name: 'Wave impedance (definition)', tex: r`Z=|E_y|/|H_x|=\omega\mu/\beta_z` },
        { id: 'wg.zte', name: 'TE10 wave impedance', tex: r`\begin{gathered}Z_{\text{TE}_{10}}=\frac{\omega\mu_0}{\sqrt{(\omega/c)^2-(\pi/a)^2}}\\=\eta_0\frac{\lambda_g}{\lambda}=\frac{\eta_0}{\sqrt{1-(f_c/f)^2}}\end{gathered}` },
        { id: 'wg.alpha', name: 'Below cutoff', tex: r`\alpha=\sqrt{(n\pi/a)^2-(\omega/c)^2};\qquad \text{atten. (dB)}=8.686\,\alpha\ell` },
      ],
    },
    {
      title: 'Transmission lines, VSWR, Smith chart',
      lines: [
        { id: 'tl.vs', name: 'Voltage on the line', tex: r`V_s(z)=V_0e^{-j\beta z}\big(1+\Gamma_Le^{j2\beta z}\big)` },
        { id: 'tl.gamma', name: 'Load reflection coefficient', tex: r`\Gamma_L=\frac{Z_L-Z_0}{Z_L+Z_0}=|\Gamma_L|e^{j\phi_L}` },
        { id: 'tl.gammad', name: 'Γ along the line, and back to ZL', tex: r`\Gamma(d)=\Gamma_Le^{-j2\beta d},\qquad Z_L=Z_0\frac{1+\Gamma_L}{1-\Gamma_L}` },
        { id: 'tl.zd', name: 'Input impedance', tex: r`Z(d)=Z_0\frac{Z_L+jZ_0\tan\beta d}{Z_0+jZ_L\tan\beta d}` },
        { id: 'tl.quarter', name: 'Quarter and half wave', tex: r`\lambda/4:\ Z=Z_0^2/Z_L;\qquad \lambda/2:\ Z=Z_L` },
        { id: 'tl.vmax', name: 'Voltage maximum and minimum', tex: r`V_{\max}=|V_0|(1+|\Gamma_L|),\qquad V_{\min}=|V_0|(1-|\Gamma_L|)` },
        { id: 'tl.vswr', name: 'VSWR', tex: r`S=\frac{V_{\max}}{V_{\min}}=\frac{1+|\Gamma_L|}{1-|\Gamma_L|},\qquad |\Gamma_L|=\frac{S-1}{S+1}` },
        { id: 'tl.zext', name: 'Impedance at the extremes', tex: r`Z(d_{\max})=SZ_0,\qquad Z(d_{\min})=Z_0/S` },
        { id: 'tl.dmax', name: 'Where the extremes are', tex: r`d_{\max}=\phi_L\lambda_g/(4\pi)+m\lambda_g/2;\qquad d_{\min}=d_{\max}+\lambda_g/4` },
        { id: 'tl.special', name: 'Special loads', tex: r`\text{open: }\Gamma_L\to+1;\quad \text{short: }\Gamma_L=-1;\quad \text{pure reactance: }|\Gamma_L|=1` },
        { id: 'tl.power', name: 'Power', tex: r`\begin{gathered}P_{\text{inc}}=|V_0|^2/(2Z_0),\quad P_{\text{ref}}=|\Gamma_L|^2P_{\text{inc}},\\ P_L=P_{\text{inc}}(1-|\Gamma_L|^2)\end{gathered}` },
        { id: 'tl.loss', name: 'Return loss and mismatch loss', tex: r`\begin{gathered}\text{RL}=-20\log_{10}|\Gamma_L|\ \text{dB};\\ \text{ML}=-10\log_{10}(1-|\Gamma_L|^2)\ \text{dB}\end{gathered}` },
        { id: 'tl.zlmin', name: 'Load from S and the first minimum', tex: r`Z_L=Z_0\frac{1-jS\tan\beta d_{\min}}{S-j\tan\beta d_{\min}}` },
        { id: 'tl.wg', name: 'In a waveguide', tex: r`\text{WG: }Z_0\to Z_{\text{TE}_{10}};\qquad f=c\sqrt{1/\lambda_g^2+1/(2a)^2}` },
        { id: 'tl.smith', name: 'Smith chart', tex: r`\begin{gathered}z=(1+\Gamma)/(1-\Gamma);\quad \text{toward generator: clockwise};\\ \text{full turn}=\lambda_g/2;\quad d=(\lambda_g/4)(\theta/180^\circ)\end{gathered}` },
      ],
    },
    {
      title: 'Radiation, far fields, patterns',
      lines: [
        { id: 'rad.far', name: 'Far field', tex: r`\text{far field: } r>2D^2/\lambda` },
        { id: 'rad.planes', name: 'Pattern planes', tex: r`x\text{-}y:\ \theta=90^\circ;\quad y\text{-}z:\ \phi=90^\circ;\quad x\text{-}z:\ \phi=0^\circ` },
        { id: 'rad.metrics', name: 'Pattern metrics', tex: r`\text{metrics: SLL, HPBW }(-3\ \text{dB}),\ \text{FBR}` },
      ],
    },
    {
      title: 'Dipoles, monopoles, patch',
      lines: [
        { id: 'ant.hertz', name: 'Hertzian dipole', tex: r`E_\theta=j\frac{\eta\beta I_0\,dl}{4\pi}\sin\theta\,\frac{e^{-j\beta r}}{r}` },
        { id: 'ant.mono', name: 'Quarter-wave monopole', tex: r`\lambda/4\ \text{monopole: } L\approx\lambda_0/4,\quad R_{\text{in}}\approx36\ \Omega` },
        { id: 'ant.patch', name: 'Patch', tex: r`\text{patch: } L\approx\lambda_g/2\ \text{(open edges)};\quad \text{HPBW}\propto1/\text{Area (array)}` },
      ],
    },
    {
      title: 'Antenna arrays',
      lines: [
        { id: 'arr.mult', name: 'Pattern multiplication', tex: r`E_{\text{tot}}=(\text{element pattern})\times(\text{AF})` },
        { id: 'arr.af', name: 'Array factor', tex: r`\text{AF}=\sum_{n=0}^{N-1}a_ne^{jn\psi},\qquad \psi=kd\cos\theta+\beta` },
        { id: 'arr.uniform', name: 'Uniform array', tex: r`\text{uniform }(a_n=1):\ |\text{AF}|=\left|\frac{\sin(N\psi/2)}{\sin(\psi/2)}\right|` },
        { id: 'arr.max', name: 'Main beam direction', tex: r`\theta_{\max}=\cos^{-1}\!\big(-\beta/(kd)\big)` },
      ],
    },
    {
      title: 'Friis',
      lines: [
        { id: 'friis.pr', name: 'Friis equation and free-space loss', tex: r`\begin{gathered}P_r=P_tG_tG_r\left(\frac{\lambda}{4\pi r}\right)^2;\\ L_{\text{fs}}=20\log_{10}(4\pi r/\lambda)\ \text{dB}\end{gathered}` },
        { id: 'friis.g', name: 'Gain of two identical antennas', tex: r`\text{identical antennas: } G=\sqrt{P_r/P_t}\cdot(4\pi d/\lambda)` },
      ],
    },
  ],
};
