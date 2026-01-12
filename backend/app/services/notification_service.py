import subprocess
import platform
from typing import Optional

class NotificationService:
    def __init__(self):
        self.enabled = True
        self.is_macos = platform.system() == 'Darwin'
    
    def send_notification(self, title: str, message: str, sound: bool = True) -> bool:
        """Send macOS notification using osascript"""
        if not self.enabled or not self.is_macos:
            print(f"[NOTIFICATION] {title}: {message}")
            return False
        
        try:
            # Use osascript for reliable macOS notifications
            sound_param = "sound name \"Glass\"" if sound else ""
            script = f'''
                display notification "{message}" with title "{title}" {sound_param}
            '''
            
            subprocess.run(
                ['osascript', '-e', script],
                capture_output=True,
                text=True,
                check=True
            )
            print(f"✅ Notification sent: {title}")
            return True
        except Exception as e:
            print(f"❌ Notification failed: {e}")
            # Fallback to terminal-notifier if available
            try:
                subprocess.run([
                    'terminal-notifier',
                    '-title', title,
                    '-message', message,
                    '-sound', 'Glass' if sound else ''
                ], check=False)
                return True
            except:
                print(f"[NOTIFICATION FALLBACK] {title}: {message}")
                return False
    
    def send_storage_alert(self, alert_type: str, free_gb: float):
        """Send storage-specific alert"""
        if alert_type == 'critical':
            self.send_notification(
                "⚠️ Critical Storage Warning",
                f"Only {free_gb:.1f}GB free! Clean up files immediately.",
                sound=True
            )
        elif alert_type == 'warning':
            self.send_notification(
                "⚡ Storage Warning",
                f"Low storage: {free_gb:.1f}GB remaining. Consider cleaning up.",
                sound=False
            )
    
    def send_cleanup_complete(self, deleted_count: int, size_mb: float):
        """Notify cleanup completion"""
        self.send_notification(
            "✅ Cleanup Complete",
            f"Deleted {deleted_count} files, freed {size_mb:.1f}MB",
            sound=False
        )
