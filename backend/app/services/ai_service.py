import os
from typing import List, Dict
from datetime import datetime
import json

try:
    from langchain_ollama import ChatOllama
    OLLAMA_AVAILABLE = True
except ImportError:
    OLLAMA_AVAILABLE = False

class StorageAnalysisAI:
    def __init__(self):
        # Use Ollama local LLM
        self.llm = None
        self.use_ai = False
        
        if OLLAMA_AVAILABLE:
            try:
                self.llm = ChatOllama(
                    model="llama3.1:8b",
                    temperature=0.3,
                    base_url="http://localhost:11434"
                )
                self.use_ai = True
                print("✅ AI Service initialized with Ollama (llama3.1:8b)")
            except Exception as e:
                print(f"⚠️ Ollama not available, using rule-based analysis: {e}")
        else:
            print("⚠️ langchain-ollama not installed, using rule-based analysis")
    
    def analyze_file_for_deletion(self, file_info: Dict) -> Dict:
        """
        Analyze a file and provide detailed deletion recommendation
        """
        # Use AI if available
        if self.use_ai and self.llm:
            try:
                return self._ai_analysis(file_info)
            except Exception as e:
                print(f"AI analysis failed, using rule-based: {e}")
                return self._rule_based_analysis(file_info)
        
        return self._rule_based_analysis(file_info)
    
    def _ai_analysis(self, file_info: Dict) -> Dict:
        """AI-powered analysis using Ollama"""
        try:
            prompt = f"""Analyze this file for deletion safety on macOS:

Path: {file_info.get('path')}
Size: {file_info.get('size_mb')} MB
Category: {file_info.get('category')}
Last Accessed: {file_info.get('last_accessed')}

Provide your analysis in JSON format:
{{
    "recommendation": "DELETE|KEEP|REVIEW",
    "confidence": 0-100,
    "risk": "LOW|MEDIUM|HIGH|CRITICAL",
    "reasoning": "2-3 sentence explanation"
}}

Consider:
- System file importance
- Data recoverability
- User workflow impact
- Cache vs permanent data"""

            response = self.llm.invoke(prompt)
            result_text = response.content
            
            # Try to parse JSON from response
            try:
                # Extract JSON from response
                import re
                json_match = re.search(r'\{.*\}', result_text, re.DOTALL)
                if json_match:
                    ai_result = json.loads(json_match.group())
                    return {
                        "recommendation": ai_result.get("recommendation", "REVIEW"),
                        "confidence": int(ai_result.get("confidence", 50)),
                        "risk": ai_result.get("risk", "MEDIUM"),
                        "reasoning": ai_result.get("reasoning", result_text[:200]),
                        "should_delete": ai_result.get("recommendation") == "DELETE",
                        "auto_safe": ai_result.get("risk") == "LOW" and ai_result.get("recommendation") == "DELETE"
                    }
            except:
                pass
            
            # Fallback to text parsing
            rec = "REVIEW"
            if "delete" in result_text.lower() and "safe" in result_text.lower():
                rec = "DELETE"
            elif "keep" in result_text.lower():
                rec = "KEEP"
            
            return {
                "recommendation": rec,
                "confidence": 70,
                "risk": "MEDIUM",
                "reasoning": result_text[:300],
                "should_delete": rec == "DELETE",
                "auto_safe": False
            }
            
        except Exception as e:
            print(f"AI analysis error: {e}")
            return self._rule_based_analysis(file_info)
    
    def _rule_based_analysis(self, file_info: Dict) -> Dict:
        """Rule-based fallback analysis"""
        path = file_info.get('path', '').lower()
        category = file_info.get('category', '').lower()
        size_mb = file_info.get('size_mb', 0)
        last_accessed = file_info.get('last_accessed')
        
        # Calculate days since last access
        days_old = 0
        if last_accessed:
            try:
                if isinstance(last_accessed, str):
                    last_accessed = datetime.fromisoformat(last_accessed.replace('Z', '+00:00'))
                days_old = (datetime.now() - last_accessed.replace(tzinfo=None)).days
            except:
                days_old = 0
        
        recommendation = "REVIEW"
        confidence = 50
        risk = "MEDIUM"
        reasoning = ""
        
        # Browser cache - safe to delete
        if category == 'browser' or any(x in path for x in ['cache', 'safari', 'chrome', 'firefox']):
            recommendation = "DELETE"
            confidence = 95
            risk = "LOW"
            reasoning = f"Browser cache files are safe to delete and regenerate automatically. This file hasn't been accessed in {days_old} days and is using {size_mb:.1f} MB."
        
        # System temp files
        elif category == 'temp' or '/tmp/' in path or 'temp' in path:
            recommendation = "DELETE"
            confidence = 90
            risk = "LOW"
            reasoning = f"Temporary files are meant to be deleted. System creates these automatically and they're not needed after {days_old} days."
        
        # Old logs
        elif category == 'logs' or '.log' in path:
            if days_old > 30:
                recommendation = "DELETE"
                confidence = 85
                risk = "LOW"
                reasoning = f"Log files older than 30 days ({days_old} days old) are rarely needed unless debugging. Safe to delete to free {size_mb:.1f} MB."
            else:
                recommendation = "KEEP"
                confidence = 70
                risk = "MEDIUM"
                reasoning = "Recent log files may be needed for troubleshooting current issues."
        
        # Xcode derived data
        elif 'xcode' in path or 'deriveddata' in path:
            recommendation = "DELETE"
            confidence = 90
            risk = "LOW"
            reasoning = "Xcode DerivedData is build cache that regenerates on next build. Safe to delete and frees significant space."
        
        # Package manager cache
        elif category == 'package_manager' or any(x in path for x in ['npm', 'pip', '.cache', 'yarn']):
            if days_old > 60:
                recommendation = "DELETE"
                confidence = 85
                risk = "LOW"
                reasoning = f"Package manager cache older than 60 days can be safely deleted. Packages will re-download if needed."
            else:
                recommendation = "REVIEW"
                confidence = 60
                risk = "MEDIUM"
                reasoning = "Recent package cache may speed up installations. Consider keeping unless space is critical."
        
        # Large files in Downloads/Desktop
        elif any(x in path for x in ['downloads', 'desktop', 'documents']):
            if size_mb > 100:
                recommendation = "REVIEW"
                confidence = 40
                risk = "HIGH"
                reasoning = f"Large file ({size_mb:.1f} MB) in user folder. Review manually - may be important. Last accessed {days_old} days ago."
            else:
                recommendation = "REVIEW"
                confidence = 30
                risk = "HIGH"
                reasoning = "User files should be reviewed manually before deletion to avoid data loss."
        
        # System files - never delete
        elif any(x in path for x in ['/system/', '/library/frameworks', '/applications/']):
            recommendation = "KEEP"
            confidence = 100
            risk = "CRITICAL"
            reasoning = "System files are essential for macOS operation. Never delete these."
        
        else:
            recommendation = "REVIEW"
            confidence = 50
            risk = "MEDIUM"
            reasoning = f"Unrecognized file type. Manual review recommended before deletion. File is {days_old} days old."
        
        return {
            "recommendation": recommendation,
            "confidence": confidence,
            "risk": risk,
            "reasoning": reasoning,
            "should_delete": recommendation == "DELETE",
            "auto_safe": risk == "LOW" and recommendation == "DELETE"
        }
    
    def batch_analyze_files(self, files: List[Dict]) -> List[Dict]:
        """Analyze multiple files efficiently"""
        results = []
        for file_info in files:
            analysis = self.analyze_file_for_deletion(file_info)
            results.append({
                **file_info,
                **analysis
            })
        return results
