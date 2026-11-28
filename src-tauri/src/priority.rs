//! Lowers Cutout's priority while a cutout is being made, so the rest of the
//! computer (other programs, the desktop, a video call) stays responsive on a
//! weak or busy PC, instead of the AI work taking every bit of CPU time.
//!
//! The priority goes back to normal when the cutout is done. Only Windows is
//! handled; on other systems this does nothing.

/// Keeps the priority lowered for as long as it is alive.
pub struct LowPriority {
    /// The process's earlier priority class, set only when this changed it.
    #[cfg(windows)]
    restore_to: Option<u32>,
}

#[cfg(windows)]
pub fn lower_while_running() -> LowPriority {
    use windows_sys::Win32::System::Threading::{
        GetCurrentProcess, GetPriorityClass, SetPriorityClass, BELOW_NORMAL_PRIORITY_CLASS,
    };

    // SAFETY: plain Win32 calls on this process's own pseudo-handle.
    unsafe {
        let process = GetCurrentProcess();
        let previous = GetPriorityClass(process);
        if previous != 0
            && previous != BELOW_NORMAL_PRIORITY_CLASS
            && SetPriorityClass(process, BELOW_NORMAL_PRIORITY_CLASS) != 0
        {
            return LowPriority {
                restore_to: Some(previous),
            };
        }
    }
    LowPriority { restore_to: None }
}

#[cfg(windows)]
impl Drop for LowPriority {
    fn drop(&mut self) {
        use windows_sys::Win32::System::Threading::{GetCurrentProcess, SetPriorityClass};

        if let Some(previous) = self.restore_to {
            // SAFETY: same as above; puts back the value read earlier.
            unsafe {
                SetPriorityClass(GetCurrentProcess(), previous);
            }
        }
    }
}

#[cfg(not(windows))]
pub fn lower_while_running() -> LowPriority {
    LowPriority {}
}
