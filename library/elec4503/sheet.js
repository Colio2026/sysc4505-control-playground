// The ELEC 4503 formula sheet, transcribed line by line from ELEC4503_Final_Fall2026_Cover_and_Formula_Sheet.pdf
// (the final exam's sheet, Fall 2026; it replaced the midterm sheet on 2026-12-12).
// Steps point at a line by id ({sheet: 'wg.fc'}); in Exam mode the player picks that line from here.
// If the sheet changes again, change this file: levels only refer to ids.
const r = String.raw;

export default {
  title: 'ELEC 4503A RF Lines & Antennas: Final Exam Formula Sheet (Fall 2026)',
  sections: [
    {
      title: 'Constants and basics',
      lines: [
        { id: 'c.consts', name: 'Constants', tex: r`\begin{gathered}\varepsilon_0=8.854\times10^{-12}\ \text{F/m},\quad \mu_0=4\pi\times10^{-7}\ \text{H/m},\\ c=3\times10^{8}\ \text{m/s}\end{gathered}` },
        { id: 'c.eta', name: 'Free-space impedance', tex: r`\eta_0=\sqrt{\mu_0/\varepsilon_0}=120\pi\approx377\ \Omega` },
        { id: 'c.lambda', name: 'Frequency, wavelength, wavenumber', tex: r`\begin{gathered}\omega=2\pi f,\quad k_0=\omega/c,\quad \lambda=v/f\ \ (\text{free space: }v=c),\\ \beta=\omega/v=2\pi/\lambda\end{gathered}` },
        { id: 'c.db', name: 'Decibels and gain in dB', tex: r`\begin{gathered}\text{dB}=20\log_{10}|V_2/V_1|=10\log_{10}(P_2/P_1);\\ G_{\text{dB}}=10\log_{10}G\ \text{ so }\ G=10^{G_{\text{dB}}/10}\end{gathered}` },
        { id: 'c.dbm', name: 'dBm', tex: r`\text{dBm}=10\log_{10}(P/1\ \text{mW})` },
        { id: 'c.s11', name: '|Γ| from S11 in dB', tex: r`|\Gamma|^2=10^{S_{11}(\text{dB})/10}` },
        { id: 'c.trig', name: 'Two identities', tex: r`\begin{gathered}\cos A\cos B=\tfrac12[\cos(A-B)+\cos(A+B)];\\ 1+e^{jx}=2e^{jx/2}\cos(x/2)\end{gathered}` },
        { id: 'c.domega', name: 'Solid angle element', tex: r`d\Omega=\sin\theta\,d\theta\,d\phi` },
      ],
    },
    {
      title: 'Rectangular waveguide (any filling)',
      lines: [
        { id: 'wg.fc', name: 'Cutoff frequency', tex: r`f_{c,mn}=\frac{c}{2\sqrt{\mu_r\varepsilon_r}}\sqrt{\left(\frac{m}{a}\right)^2+\left(\frac{n}{b}\right)^2}` },
        { id: 'wg.modes', name: 'Which modes exist', tex: r`\begin{gathered}\text{TE}_{mn}:\ m,n\text{ not both zero};\\ \text{TM}_{mn}\text{ requires }m,n\ge1\end{gathered}` },
        { id: 'wg.band', name: 'Single-mode band', tex: r`\begin{gathered}\text{single-mode (TE}_{10}\text{ only):}\\ f_{c,10}\lt f\lt\min(f_{c,20},f_{c,01})\end{gathered}` },
        { id: 'wg.beta', name: 'Cutoff wavenumber and β', tex: r`k_c=\sqrt{(m\pi/a)^2+(n\pi/b)^2},\quad \beta=\sqrt{\mu_r\varepsilon_r k_0^2-k_c^2}` },
        { id: 'wg.vel', name: 'Guide wavelength and phase velocity', tex: r`\lambda_g=2\pi/\beta,\qquad v_p=\omega/\beta` },
        { id: 'wg.zte', name: 'TE wave impedance', tex: r`\begin{gathered}Z_{\text{TE}}=\omega\mu/\beta=\omega\mu_r\mu_0/\beta;\\ \text{in air, }Z_{\text{TE}}=\eta_0\lambda_g/\lambda_0=\frac{\eta_0}{\sqrt{1-(f_c/f)^2}}\end{gathered}` },
        { id: 'wg.lg', name: 'λ0, λg and a (TE10, air)', tex: r`\frac{1}{\lambda_0^2}=\frac{1}{\lambda_g^2}+\frac{1}{(2a)^2}\quad(\text{TE}_{10},\ \text{air-filled})` },
        { id: 'wg.iface', name: 'Dielectric interface', tex: r`\Gamma=\frac{Z_2-Z_1}{Z_2+Z_1},\qquad P_{\text{refl}}/P_{\text{inc}}=|\Gamma|^2` },
      ],
    },
    {
      title: 'Transmission lines, VSWR',
      lines: [
        { id: 'tl.gamma', name: 'Load reflection coefficient, and back to ZL', tex: r`\Gamma_L=\frac{Z_L-Z_0}{Z_L+Z_0}=|\Gamma_L|e^{j\phi_L},\qquad Z_L=Z_0\frac{1+\Gamma_L}{1-\Gamma_L}` },
        { id: 'tl.y', name: 'Admittance', tex: r`y_L=1/z_L,\qquad Y_L=1/Z_L=y_L/Z_0` },
        { id: 'tl.vswr', name: 'VSWR', tex: r`S=\frac{V_{\max}}{V_{\min}}=\frac{1+|\Gamma_L|}{1-|\Gamma_L|},\qquad |\Gamma_L|=\frac{S-1}{S+1}` },
        { id: 'tl.vmax', name: 'Voltage and current maximum and minimum', tex: r`\begin{gathered}|V|_{\max}=|V_0^+|(1+|\Gamma_L|),\quad |V|_{\min}=|V_0^+|(1-|\Gamma_L|)\\ |I|_{\max}=|V|_{\max}/Z_0,\quad |I|_{\min}=|V|_{\min}/Z_0\end{gathered}` },
        { id: 'tl.vz', name: 'Voltage on the line', tex: r`V(z)\propto1+\Gamma_Le^{-j2\beta z}\quad(z\text{ measured from the load})` },
        { id: 'tl.spacing', name: 'Spacing of the extremes', tex: r`\begin{gathered}\text{successive minima (or maxima): }\lambda_g/2\text{ apart};\\ \text{a maximum and the adjacent minimum: }\lambda_g/4\text{ apart}\end{gathered}` },
        { id: 'tl.dmax', name: 'Where the extremes are', tex: r`d_{\max}=\frac{\phi_L\lambda_g}{4\pi}+\frac{m\lambda_g}{2},\qquad d_{\min}=d_{\max}+\frac{\lambda_g}{4}` },
        { id: 'tl.phimin', name: 'Load phase from a minimum', tex: r`\text{at a voltage minimum: }\phi_L=\pi+2\beta d_{\min}` },
        { id: 'tl.zext', name: 'Impedance at the extremes', tex: r`\begin{gathered}\text{at a }V_{\max}:\ Z=SZ_0\ (\text{real});\\ \text{at a }V_{\min}:\ Z=Z_0/S\ (\text{real})\end{gathered}` },
        { id: 'tl.power', name: 'Power', tex: r`\begin{gathered}P_{\text{inc}}=\frac{|V_0^+|^2}{2Z_0},\quad P_{\text{refl}}=|\Gamma|^2P_{\text{inc}},\\ P_{\text{del}}=P_{\text{inc}}(1-|\Gamma|^2)\end{gathered}` },
        { id: 'tl.loss', name: 'Mismatch loss', tex: r`\text{mismatch loss}=-10\log_{10}(1-|\Gamma|^2)` },
      ],
    },
    {
      title: 'Radiated power, directivity, gain',
      lines: [
        { id: 'rad.h', name: 'Far field: H from E', tex: r`\begin{gathered}\mathbf{H}_s=\hat{\mathbf{a}}_r\times\mathbf{E}_s/\eta,\quad \mathbf{E}_s=\eta\,\mathbf{H}_s\times\hat{\mathbf{a}}_r\\ (\text{so }E_\theta=\eta H_\phi)\end{gathered}` },
        { id: 'rad.pave', name: 'Average power density', tex: r`\boldsymbol{\mathcal{P}}_{\text{ave}}=\tfrac12\text{Re}\{\mathbf{E}_s\times\mathbf{H}_s^*\}=\frac{|E_s|^2}{2\eta}\,\hat{\mathbf{a}}_r` },
        { id: 'rad.prad', name: 'Radiated power', tex: r`P_{\text{rad}}=\oint\boldsymbol{\mathcal{P}}_{\text{ave}}\cdot d\mathbf{S}=\int_0^{2\pi}\!\!\int_0^{\pi}\mathcal{P}_{\text{ave}}\,r^2\sin\theta\,d\theta\,d\phi` },
        { id: 'rad.rrad', name: 'Radiation resistance', tex: r`P_{\text{rad}}=\tfrac12I_0^2R_{\text{rad}}\ \text{ so }\ R_{\text{rad}}=2P_{\text{rad}}/I_0^2` },
        { id: 'rad.u', name: 'Radiation intensity and directive gain', tex: r`U=r^2\mathcal{P}_{\text{ave}};\qquad D(\theta,\phi)=\frac{4\pi r^2\mathcal{P}_{\text{ave}}}{P_{\text{rad}}}=\frac{4\pi U}{P_{\text{rad}}}` },
        { id: 'rad.dmax', name: 'Directivity', tex: r`D_{\max}=\frac{4\pi U_{\max}}{P_{\text{rad}}}` },
        { id: 'rad.eff', name: 'Efficiency and gain', tex: r`\text{efficiency }\eta_r=P_{\text{rad}}/P_{\text{in}},\qquad G=\eta_rD` },
        { id: 'rad.far', name: 'Far-field distance', tex: r`\text{far-field distance: }r>2D_{\text{ant}}^2/\lambda` },
      ],
    },
    {
      title: 'Antenna arrays',
      lines: [
        { id: 'arr.mult', name: 'Pattern multiplication', tex: r`\begin{gathered}E_{\text{tot}}=(\text{element pattern})\times(\text{AF});\\ \text{Hertzian dipole along }z:\ |E_\theta|\propto\sin\theta\end{gathered}` },
        { id: 'arr.af', name: 'Array factor', tex: r`\text{AF}=\sum_{n=0}^{N-1}a_ne^{jn\psi},\qquad \psi=\beta d\cos\theta+\alpha` },
        { id: 'arr.uniform', name: 'Uniform array', tex: r`\begin{gathered}\text{uniform }(a_n=1):\ |\text{AF}|=\left|\frac{\sin(N\psi/2)}{\sin(\psi/2)}\right|\\ (\text{peak value }N\text{ at }\psi=0)\end{gathered}` },
        { id: 'arr.binom', name: 'Binomial array', tex: r`\begin{gathered}\text{binomial: amplitudes }a_n\text{ are taken}\\ \text{from Pascal's triangle}\end{gathered}` },
        { id: 'arr.max', name: 'Main beam direction', tex: r`\begin{gathered}\text{main beam: }\theta_{\max}=\cos^{-1}\!\big(-\alpha/(\beta d)\big)\\ \text{when that angle is real}\end{gathered}` },
      ],
    },
    {
      title: 'Friis and radar',
      lines: [
        { id: 'friis.pr', name: 'Friis equation', tex: r`\begin{gathered}P_r=P_tG_tG_r\left(\frac{\lambda}{4\pi r}\right)^2\\ \times(1-|\Gamma_t|^2)(1-|\Gamma_r|^2)|\hat{\mathbf{u}}_t\cdot\hat{\mathbf{u}}_r|^2\end{gathered}` },
        { id: 'friis.ae', name: 'Effective area', tex: r`A_e=\frac{G\lambda^2}{4\pi}` },
        { id: 'friis.lfs', name: 'Free-space loss', tex: r`\text{free-space loss (dB)}=20\log_{10}(4\pi r/\lambda)` },
        { id: 'radar.dens', name: 'Power density at range r', tex: r`\mathcal{P}=\frac{P_tG_t}{4\pi r^2}` },
        { id: 'radar.rcs', name: 'Radar cross section', tex: r`\begin{gathered}\text{scattered power}=\sigma\,\mathcal{P}_{\text{inc}};\\ \text{density at range }R\text{ from the target}=\sigma\,\mathcal{P}_{\text{inc}}/(4\pi R^2)\end{gathered}` },
        { id: 'radar.bist', name: 'Bistatic radar', tex: r`\frac{P_r}{P_t}=\frac{G_TG_R\lambda^2\sigma}{(4\pi)^3r_1^2r_2^2}` },
        { id: 'radar.mono', name: 'Monostatic radar', tex: r`\frac{P_r}{P_t}=\frac{G_t^2\lambda^2\sigma}{(4\pi)^3r^4}` },
      ],
    },
    {
      title: 'FMCW',
      lines: [
        { id: 'fmcw.chirp', name: 'The chirp', tex: r`\begin{gathered}y(t)=A\cos(\omega_0t+\tfrac12\alpha t^2),\\ \omega(t)=\omega_0+\alpha t,\quad \alpha=2\pi B/T\end{gathered}` },
        { id: 'fmcw.range', name: 'Range from the beat frequency', tex: r`\begin{gathered}t_0=2d/c,\quad \omega_B=\alpha t_0=2\alpha d/c,\\ d=\omega_Bc/(2\alpha)=f_BcT/(2B)\end{gathered}` },
        { id: 'fmcw.res', name: 'Range resolution', tex: r`\Delta R=c/(2B)` },
      ],
    },
    {
      title: 'Useful integrals',
      lines: [
        { id: 'int.sin2cos', name: 'Integral of sin²θ cos θ', tex: r`\int\sin^2\theta\cos\theta\,d\theta=\tfrac13\sin^3\theta` },
        { id: 'int.onecos', name: 'Integral of (1 + cos θ)² sin θ', tex: r`\int(1+\cos\theta)^2\sin\theta\,d\theta=-\tfrac13(1+\cos\theta)^3` },
      ],
    },
  ],
};
