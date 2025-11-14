#!/usr/bin/env python3
"""
Payroll December 2025 Clean Test
Szybki test POST /api/payroll/calculate na czystym miesiącu 2025-12 
z parametrem employee_ids tylko dla testowych dwóch pracowników
"""

import requests
import json
import time
import os
from datetime import datetime, timezone, timedelta

# Get backend URL from frontend .env
def get_backend_url():
    try:
        with open('/app/frontend/.env', 'r') as f:
            for line in f:
                if line.startswith('REACT_APP_BACKEND_URL='):
                    return line.split('=', 1)[1].strip()
    except:
        pass
    return "https://elektron-biz.preview.emergentagent.com"

BASE_URL = get_backend_url()
API_URL = f"{BASE_URL}/api"

def test_payroll_december_2025_clean():
    """
    Szybki test POST /api/payroll/calculate na czystym miesiącu 2025-12 
    z parametrem employee_ids tylko dla testowych dwóch pracowników
    """
    print("\n" + "="*80)
    print("PAYROLL DECEMBER 2025 CLEAN TEST - Zgodnie z żądaniem użytkownika")
    print("="*80)
    
    # KROK 1: Ustaw ustawienia payroll
    print("\n=== KROK 1: PUT /api/payroll/settings ===")
    settings_url = f"{API_URL}/payroll/settings"
    settings_data = {
        "daily_hours_threshold": 8,
        "weekly_hours_threshold": 40,
        "overtime_multiplier_daily": 1.5,
        "overtime_multiplier_weekly": 1.5,
        "sunday_multiplier": 2.0,
        "rounding_increment_hours": 0.25
    }
    
    try:
        response = requests.put(settings_url, json=settings_data, headers={"Content-Type": "application/json"}, timeout=15)
        if response.status_code == 200:
            print("✅ Ustawienia payroll zaktualizowane")
            print(f"   daily_hours_threshold: {settings_data['daily_hours_threshold']}")
            print(f"   weekly_hours_threshold: {settings_data['weekly_hours_threshold']}")
            print(f"   overtime_multiplier_daily: {settings_data['overtime_multiplier_daily']}")
            print(f"   overtime_multiplier_weekly: {settings_data['overtime_multiplier_weekly']}")
            print(f"   sunday_multiplier: {settings_data['sunday_multiplier']}")
            print(f"   rounding_increment_hours: {settings_data['rounding_increment_hours']}")
        else:
            print(f"❌ Błąd aktualizacji ustawień: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Błąd aktualizacji ustawień: {e}")
        return False
    
    # KROK 2: Utwórz dwóch pracowników testowych
    print("\n=== KROK 2: Utwórz pracowników testowych ===")
    
    # Jan 35.5 zł/h
    jan_data = {
        "name": "Jan Testowy Grudzień",
        "hourly_rate": 35.5,
        "notes": "Testowy pracownik - grudzień 2025"
    }
    
    try:
        response = requests.post(f"{API_URL}/employees", json=jan_data, headers={"Content-Type": "application/json"}, timeout=15)
        if response.status_code == 200:
            jan_id = response.json()["id"]
            print(f"✅ Jan utworzony: ID={jan_id}, stawka=35.5 zł/h")
        else:
            print(f"❌ Błąd tworzenia Jana: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Błąd tworzenia Jana: {e}")
        return False
    
    # Marek 40.0 zł/h
    marek_data = {
        "name": "Marek Testowy Grudzień",
        "hourly_rate": 40.0,
        "notes": "Testowy pracownik - grudzień 2025"
    }
    
    try:
        response = requests.post(f"{API_URL}/employees", json=marek_data, headers={"Content-Type": "application/json"}, timeout=15)
        if response.status_code == 200:
            marek_id = response.json()["id"]
            print(f"✅ Marek utworzony: ID={marek_id}, stawka=40.0 zł/h")
        else:
            print(f"❌ Błąd tworzenia Marka: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Błąd tworzenia Marka: {e}")
        return False
    
    # KROK 3: Dodaj wpisy hours w 2025-12
    print("\n=== KROK 3: Dodaj wpisy godzin w grudniu 2025 ===")
    
    # Jan: 5 dni po 9h (pn–pt), + niedziela 5h
    jan_entries = [
        {"date": "2025-12-01", "hours": 9.0, "notes": "Poniedziałek - 9h"},  # Poniedziałek
        {"date": "2025-12-02", "hours": 9.0, "notes": "Wtorek - 9h"},       # Wtorek
        {"date": "2025-12-03", "hours": 9.0, "notes": "Środa - 9h"},        # Środa
        {"date": "2025-12-04", "hours": 9.0, "notes": "Czwartek - 9h"},     # Czwartek
        {"date": "2025-12-05", "hours": 9.0, "notes": "Piątek - 9h"},       # Piątek
        {"date": "2025-12-07", "hours": 5.0, "notes": "Niedziela - 5h"}     # Niedziela
    ]
    
    print("Dodawanie wpisów dla Jana:")
    for entry in jan_entries:
        entry_data = {
            "employee_id": jan_id,
            "date": entry["date"],
            "hours": entry["hours"],
            "notes": entry["notes"]
        }
        try:
            response = requests.post(f"{API_URL}/employee-work-entries", json=entry_data, headers={"Content-Type": "application/json"}, timeout=15)
            if response.status_code == 200:
                print(f"   ✅ {entry['date']}: {entry['hours']}h - {entry['notes']}")
            else:
                print(f"   ❌ Błąd {entry['date']}: {response.status_code}")
                return False
        except Exception as e:
            print(f"   ❌ Błąd {entry['date']}: {e}")
            return False
    
    # Marek: 5 dni po 10h (pn–pt)
    marek_entries = [
        {"date": "2025-12-01", "hours": 10.0, "notes": "Poniedziałek - 10h"},  # Poniedziałek
        {"date": "2025-12-02", "hours": 10.0, "notes": "Wtorek - 10h"},        # Wtorek
        {"date": "2025-12-03", "hours": 10.0, "notes": "Środa - 10h"},         # Środa
        {"date": "2025-12-04", "hours": 10.0, "notes": "Czwartek - 10h"},      # Czwartek
        {"date": "2025-12-05", "hours": 10.0, "notes": "Piątek - 10h"}         # Piątek
    ]
    
    print("Dodawanie wpisów dla Marka:")
    for entry in marek_entries:
        entry_data = {
            "employee_id": marek_id,
            "date": entry["date"],
            "hours": entry["hours"],
            "notes": entry["notes"]
        }
        try:
            response = requests.post(f"{API_URL}/employee-work-entries", json=entry_data, headers={"Content-Type": "application/json"}, timeout=15)
            if response.status_code == 200:
                print(f"   ✅ {entry['date']}: {entry['hours']}h - {entry['notes']}")
            else:
                print(f"   ❌ Błąd {entry['date']}: {response.status_code}")
                return False
        except Exception as e:
            print(f"   ❌ Błąd {entry['date']}: {e}")
            return False
    
    # KROK 4: POST /api/payroll/calculate
    print("\n=== KROK 4: POST /api/payroll/calculate ===")
    
    payroll_data = {
        "month": "2025-12",
        "employee_ids": [jan_id, marek_id]
    }
    
    try:
        response = requests.post(f"{API_URL}/payroll/calculate", json=payroll_data, headers={"Content-Type": "application/json"}, timeout=30)
        print(f"Response status: {response.status_code}")
        
        if response.status_code == 200:
            result = response.json()
            print("✅ Payroll calculation completed")
            print(f"Full response: {json.dumps(result, indent=2, ensure_ascii=False)}")
            
            # KROK 5: Sprawdź wyniki
            print("\n=== KROK 5: Weryfikacja wyników ===")
            
            employees = result.get("employees", [])
            
            # Znajdź Jana i Marka w wynikach
            jan_result = None
            marek_result = None
            
            for emp in employees:
                if emp.get("employee_name") == "Jan Testowy Grudzień":
                    jan_result = emp
                elif emp.get("employee_name") == "Marek Testowy Grudzień":
                    marek_result = emp
            
            # Sprawdź Jana
            print("\n📊 WERYFIKACJA JANA:")
            if jan_result:
                jan_hours = jan_result.get("hours", {})
                jan_pay = jan_result.get("pay", {})
                
                print(f"Godziny Jana:")
                print(f"   base: {jan_hours.get('base')} (oczekiwane: 40)")
                print(f"   overtime_daily: {jan_hours.get('overtime_daily')} (oczekiwane: 5)")
                print(f"   overtime_weekly: {jan_hours.get('overtime_weekly')} (oczekiwane: 0)")
                print(f"   sunday: {jan_hours.get('sunday')} (oczekiwane: 5)")
                print(f"   total: {jan_hours.get('total')} (oczekiwane: 50)")
                
                print(f"Płace Jana:")
                print(f"   base: {jan_pay.get('base')} (oczekiwane: 1775.0)")
                print(f"   overtime_daily_extra: {jan_pay.get('overtime_daily_extra')} (oczekiwane: 88.75)")
                print(f"   sunday_extra: {jan_pay.get('sunday_extra')} (oczekiwane: 177.5)")
                print(f"   total: {jan_pay.get('total')} (oczekiwane: ≈2041.25)")
                
                # Weryfikacja Jana
                jan_pass = True
                if jan_hours.get('base') != 40.0:
                    print(f"   ❌ Jan base hours: expected 40.0, got {jan_hours.get('base')}")
                    jan_pass = False
                if jan_hours.get('overtime_daily') != 5.0:
                    print(f"   ❌ Jan overtime_daily: expected 5.0, got {jan_hours.get('overtime_daily')}")
                    jan_pass = False
                if jan_hours.get('overtime_weekly') != 0.0:
                    print(f"   ❌ Jan overtime_weekly: expected 0.0, got {jan_hours.get('overtime_weekly')}")
                    jan_pass = False
                if jan_hours.get('sunday') != 5.0:
                    print(f"   ❌ Jan sunday: expected 5.0, got {jan_hours.get('sunday')}")
                    jan_pass = False
                if jan_hours.get('total') != 50.0:
                    print(f"   ❌ Jan total hours: expected 50.0, got {jan_hours.get('total')}")
                    jan_pass = False
                
                # Sprawdź płace Jana (z tolerancją 0.01)
                expected_jan_base = 50.0 * 35.5  # 1775.0
                expected_jan_daily_extra = 5.0 * 35.5 * 0.5  # 88.75
                expected_jan_sunday_extra = 5.0 * 35.5 * 1.0  # 177.5
                expected_jan_total = expected_jan_base + expected_jan_daily_extra + expected_jan_sunday_extra  # 2041.25
                
                if abs(jan_pay.get('base', 0) - expected_jan_base) > 0.01:
                    print(f"   ❌ Jan base pay: expected {expected_jan_base}, got {jan_pay.get('base')}")
                    jan_pass = False
                if abs(jan_pay.get('overtime_daily_extra', 0) - expected_jan_daily_extra) > 0.01:
                    print(f"   ❌ Jan daily extra: expected {expected_jan_daily_extra}, got {jan_pay.get('overtime_daily_extra')}")
                    jan_pass = False
                if abs(jan_pay.get('sunday_extra', 0) - expected_jan_sunday_extra) > 0.01:
                    print(f"   ❌ Jan sunday extra: expected {expected_jan_sunday_extra}, got {jan_pay.get('sunday_extra')}")
                    jan_pass = False
                if abs(jan_pay.get('total', 0) - expected_jan_total) > 0.01:
                    print(f"   ❌ Jan total pay: expected {expected_jan_total}, got {jan_pay.get('total')}")
                    jan_pass = False
                
                if jan_pass:
                    print("   ✅ JAN - WSZYSTKIE OBLICZENIA POPRAWNE")
                else:
                    print("   ❌ JAN - BŁĘDY W OBLICZENIACH")
            else:
                print("❌ Jan nie znaleziony w wynikach")
                jan_pass = False
            
            # Sprawdź Marka
            print("\n📊 WERYFIKACJA MARKA:")
            if marek_result:
                marek_hours = marek_result.get("hours", {})
                marek_pay = marek_result.get("pay", {})
                
                print(f"Godziny Marka:")
                print(f"   base: {marek_hours.get('base')} (oczekiwane: 40)")
                print(f"   overtime_daily: {marek_hours.get('overtime_daily')} (oczekiwane: 10)")
                print(f"   overtime_weekly: {marek_hours.get('overtime_weekly')} (oczekiwane: 0)")
                print(f"   sunday: {marek_hours.get('sunday')} (oczekiwane: 0)")
                print(f"   total: {marek_hours.get('total')} (oczekiwane: 50)")
                
                print(f"Płace Marka:")
                print(f"   base: {marek_pay.get('base')} (oczekiwane: 2000.0)")
                print(f"   overtime_daily_extra: {marek_pay.get('overtime_daily_extra')} (oczekiwane: 200.0)")
                print(f"   total: {marek_pay.get('total')} (oczekiwane: 2200.0)")
                
                # Weryfikacja Marka
                marek_pass = True
                if marek_hours.get('base') != 40.0:
                    print(f"   ❌ Marek base hours: expected 40.0, got {marek_hours.get('base')}")
                    marek_pass = False
                if marek_hours.get('overtime_daily') != 10.0:
                    print(f"   ❌ Marek overtime_daily: expected 10.0, got {marek_hours.get('overtime_daily')}")
                    marek_pass = False
                if marek_hours.get('overtime_weekly') != 0.0:
                    print(f"   ❌ Marek overtime_weekly: expected 0.0, got {marek_hours.get('overtime_weekly')}")
                    marek_pass = False
                if marek_hours.get('sunday') != 0.0:
                    print(f"   ❌ Marek sunday: expected 0.0, got {marek_hours.get('sunday')}")
                    marek_pass = False
                if marek_hours.get('total') != 50.0:
                    print(f"   ❌ Marek total hours: expected 50.0, got {marek_hours.get('total')}")
                    marek_pass = False
                
                # Sprawdź płace Marka (z tolerancją 0.01)
                expected_marek_base = 50.0 * 40.0  # 2000.0
                expected_marek_daily_extra = 10.0 * 40.0 * 0.5  # 200.0
                expected_marek_total = expected_marek_base + expected_marek_daily_extra  # 2200.0
                
                if abs(marek_pay.get('base', 0) - expected_marek_base) > 0.01:
                    print(f"   ❌ Marek base pay: expected {expected_marek_base}, got {marek_pay.get('base')}")
                    marek_pass = False
                if abs(marek_pay.get('overtime_daily_extra', 0) - expected_marek_daily_extra) > 0.01:
                    print(f"   ❌ Marek daily extra: expected {expected_marek_daily_extra}, got {marek_pay.get('overtime_daily_extra')}")
                    marek_pass = False
                if abs(marek_pay.get('total', 0) - expected_marek_total) > 0.01:
                    print(f"   ❌ Marek total pay: expected {expected_marek_total}, got {marek_pay.get('total')}")
                    marek_pass = False
                
                if marek_pass:
                    print("   ✅ MAREK - WSZYSTKIE OBLICZENIA POPRAWNE")
                else:
                    print("   ❌ MAREK - BŁĘDY W OBLICZENIACH")
            else:
                print("❌ Marek nie znaleziony w wynikach")
                marek_pass = False
            
            # Końcowy wynik
            print("\n" + "="*80)
            if jan_pass and marek_pass:
                print("🎉 PAYROLL DECEMBER 2025 TEST: PASS")
                print("✅ Wszystkie obliczenia są poprawne")
                return True
            else:
                print("❌ PAYROLL DECEMBER 2025 TEST: FAIL")
                print("❌ Znaleziono błędy w obliczeniach")
                return False
                
        else:
            print(f"❌ Payroll calculation failed: {response.status_code}")
            try:
                error_data = response.json()
                print(f"Error details: {json.dumps(error_data, indent=2, ensure_ascii=False)}")
            except:
                print(f"Error text: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Payroll calculation error: {e}")
        return False

if __name__ == "__main__":
    # Uruchom tylko test payroll dla grudnia 2025
    print("🚀 URUCHAMIANIE TESTU PAYROLL GRUDZIEŃ 2025")
    success = test_payroll_december_2025_clean()
    
    if success:
        print("\n✅ TEST ZAKOŃCZONY SUKCESEM")
    else:
        print("\n❌ TEST ZAKOŃCZONY NIEPOWODZENIEM")